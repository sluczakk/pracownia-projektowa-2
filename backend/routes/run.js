const express = require("express");
const fs = require("fs");
const path = require("path");
const db = require("../db");
const exercises = require("../exercises");
const { getUser } = require("../middleware/token");
const { LANGUAGES, createContainer, removeContainer } = require("../runner/containers");
const { RESET_CMD, getOwnerKey, getUserContainer, releaseUserContainer } = require("../runner/userContainers");
const { runProgram } = require("../runner/runProgram");

const router = express.Router();

// ======== odpalanie kodu ========

const MAX_TEST_STDOUT = 2000;    // ile stdout pojedynczego testu odsylamy w liscie testow
const RUN_TIME_LIMIT = 12000;    // limit czasu jednego uruchomienia (12 s)
const TOTAL_TIME_LIMIT = 30000;  // limit czasu wszystkich testow razem (30 s)
const RANDOM_RUNS = 4;           // ile razy zadanie jest sprawdzane na losowych danych

// komunikaty dla uzytkownika
const STATUS_MESSAGES = {
  ok: "Program zakończył się poprawnie",
  wrong_answer: "Niepoprawny wynik",
  compile_error: "Błąd kompilacji",
  runtime_error: "Błąd wykonania programu",
  timeout: "Przekroczono limit czasu (12 s na test, 30 s łącznie)",
  memory_limit: "Przekroczono limit pamięci (256 MB)",
  output_limit: "Program wypisał za dużo danych (limit 5000 znaków)",
  server_error: "Błąd serwera, spróbuj ponownie później",
};

// statusy, po ktorych kontener mogl zostac zabity - nie uzywamy go ponownie
const FATAL_STATUSES = ["timeout", "output_limit", "memory_limit", "server_error"];

// lista testow zadania: RANDOM_RUNS losowych + przypadki brzegowe (tez losowane)
// oczekiwany wynik przypadku brzegowego liczy rozwiazanie wzorcowe zadania (solve)
function buildTests(exercise) {
  const tests = [];

  for (let i = 0; i < RANDOM_RUNS; i++) {
    const { args, expected } = exercise.generateInputOutput();
    tests.push({ kind: "random", label: `Test losowy ${i + 1}`, args, expected });
  }

  for (const edge of exercise.edgeCases ?? []) {
    const args = edge.generate();
    tests.push({ kind: "edge", label: `Przypadek brzegowy: ${edge.label}`, args, expected: exercise.solve(args) });
  }

  return tests;
}

// szczegolow bledow serwera nie pokazujemy uzytkownikowi
function visibleStderr(result) {
  return result.status === "server_error" ? "" : result.stderr;
}

// piaskownica: jedno uruchomienie bez danych
// run(i, input) uruchamia program w kontenerze; zwraca odpowiedz dla uzytkownika
async function runSandbox(run) {
  const result = await run(0, "");

  return {
    status: result.status,
    message: STATUS_MESSAGES[result.status],
    exitCode: result.exitCode,
    stdout: result.stdout,
    stderr: visibleStderr(result),
  };
}

// zadanie: wszystkie testy po kolei
// po zlym wyniku idziemy dalej (uzytkownik widzi wszystkie testy),
// po bledzie/timeoucie przerywamy - kontener mogl zginac albo nie ma skompilowanego programu

async function runExercise(tests, run) {
  const results = [];
  let firstRun = null;  // wynik pierwszego testu
  let firstFail = null; // wynik pierwszego niezaliczonego testu (z jego nazwa)
  let stopped = false;

  for (let i = 0; i < tests.length; i++) {
    const { kind, label, args, expected } = tests[i];
    const testInfo = { kind, label, input: args, expected };

    if (stopped) {
      results.push({ ...testInfo, status: "skipped" });
      continue;
    }

    const result = await run(i, args);
    if (result.status === "ok" && result.stdout.trim() !== expected.trim()) result.status = "wrong_answer";

    results.push({
      ...testInfo,
      status: result.status,
      exitCode: result.exitCode,
      stdout: result.stdout.slice(0, MAX_TEST_STDOUT),
    });

    if (!firstRun) firstRun = result;
    if (!firstFail && result.status !== "ok") firstFail = { ...result, label };
    if (result.status !== "ok" && result.status !== "wrong_answer") stopped = true;
  }

  const passed = results.filter((t) => t.status === "ok").length;
  const total = results.length;

  // wszystkie testy zaliczone
  if (!firstFail) {
    return {
      status: "ok",
      message: `Zadanie rozwiązano poprawnie (zaliczono ${total}/${total} testów)`,
      exitCode: 0,
      stdout: firstRun.stdout.slice(0, MAX_TEST_STDOUT),
      stderr: "",
      passed,
      total,
      tests: results,
    };
  }

  let message = `${STATUS_MESSAGES[firstFail.status]} - ${firstFail.label}`;
  if (firstFail.status === "wrong_answer") message = `Niepoprawny wynik - zaliczono ${passed}/${total} testów`;
  if (firstFail.status === "compile_error") message = STATUS_MESSAGES.compile_error;

  return {
    status: firstFail.status,
    message,
    exitCode: firstFail.exitCode,
    stdout: firstFail.stdout,
    stderr: visibleStderr(firstFail),
    passed,
    total,
    tests: results,
  };
}

// zapisuje rozwiazanie zalogowanego uzytkownika (niezalogowany - nic nie robi)
async function saveSolution(req, exerciseid, language, code) {
  const user = await getUser(req);
  if (!user) return;

  // jezeli zadanie w tym jezyku bylo juz rozwiazane, podmieniamy kod na najnowszy
  // (data pierwszego rozwiazania zostaje)
  db.run(
    `
    INSERT INTO solved_exercises (user_id, exercise_id, language, code)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(user_id, exercise_id, language)
    DO UPDATE SET code = excluded.code
  `,
    [user.id, exerciseid, language, code]
  );
}

router.post("/run", async (req, res) => {
  const code = req.body?.code; // przeslany kod
  const language = req.body?.language; // wybrany jezyk
  const exerciseid = req.body?.exerciseid; // wybrane zadanie; jezeli puste, to piaskownica

  // walidacja danych wejsciowych
  if (typeof code !== "string") {
    return res.status(400).json({ status: "invalid_request", message: "Brak kodu programu" });
  }

  if (!Object.hasOwn(LANGUAGES, language)) {
    return res.status(400).json({ status: "invalid_request", message: "Nieobsługiwany język programowania" });
  }

  // Object.hasOwn - tylko prawdziwe zadania, a nie np. "constructor" z prototypu obiektu
  const exercise = Object.hasOwn(exercises, exerciseid) ? exercises[exerciseid] : null;

  // dane testowe generujemy przed zajeciem kontenera
  let tests = null;
  if (exercise) {
    try {
      tests = buildTests(exercise);
    } catch (err) {
      console.error(`Blad generowania testow dla ${exerciseid}:`, err);
      return res.status(500).json({ status: "server_error", message: STATUS_MESSAGES.server_error });
    }
  }

  const ownerKey = getOwnerKey(req);
  let userBox = null; // kontener przypisany do przegladarki
  let slot = null;    // kontener, w ktorym uruchamiamy kod

  const t0 = Date.now();
  let reusable = true; // czy kontener mozna zostawic na kolejne uruchomienia

  // kolejne uruchomienie programu w kontenerze:
  // pierwsze kompiluje i uruchamia, kolejne tylko uruchamiaja skompilowany program z nowymi danymi
  const run = async (i, input) => {
    const lang = LANGUAGES[language];
    let command = i === 0 ? lang.run : lang.rerun;
    if (i === 0 && userBox) command = RESET_CMD + command;

    // limit tego uruchomienia, ale nie wiecej niz zostalo ze wspolnego limitu
    const timeLeft = t0 + TOTAL_TIME_LIMIT - Date.now();
    const timeLimit = Math.min(RUN_TIME_LIMIT, timeLeft);

    const result = timeLimit > 0
      ? await runProgram({ containerName: slot.name, command, input, timeLimit })
      : { status: "timeout", exitCode: null, stdout: "", stderr: "" };

    if (FATAL_STATUSES.includes(result.status)) reusable = false;
    return result;
  };

  try {
    if (ownerKey) userBox = await getUserContainer(ownerKey, language);
    slot = userBox ? userBox.slot : await createContainer(language);

    console.log(`[run] ${language} start, kontener: ${slot.name}${userBox ? " (wlasny)" : ""}`);

    // zapisujemy kod do katalogu kontenera
    fs.writeFileSync(path.join(slot.dir, LANGUAGES[language].sourceFile), code);

    const response = exercise ? await runExercise(tests, run) : await runSandbox(run);

    const score = exercise ? ` (${response.passed}/${response.total})` : "";
    console.log(`[run] ${language} ${response.status}${score} po ${Date.now() - t0} ms`);

    // zapisujemy w tle (bez await) - odpowiedz nie czeka na baze
    if (exercise && response.status === "ok") saveSolution(req, exerciseid, language, code);

    res.json(response);
  } catch (err) {
    console.error("Blad podczas uruchamiania:", err);
    reusable = false;
    if (!res.headersSent) {
      res.status(500).json({ status: "server_error", message: STATUS_MESSAGES.server_error });
    }
  } finally {
    // zwalniamy kontener
    if (userBox) {
      releaseUserContainer(userBox, reusable);
    } else if (slot) {
      removeContainer(slot); // kontener jednorazowy - zawsze usuwamy
    }
  }
});

module.exports = router;
