import { useState } from "react";
import Editor, { loader } from "@monaco-editor/react";

import { request } from "../api/request";
import { SANDBOX_CODE, EXERCISE_CODE } from "../constants/defaultCode";

// na produkcji edytor laduje sie z naszego serwera zamiast z CDN
if (import.meta.env.PROD) loader.config({ paths: { vs: "/vs" } });

// rozszerzenie wczytanego pliku -> jezyk
const EXTENSION_TO_LANGUAGE = {
  py: "python",
  java: "java",
  cpp: "cpp",
};

const MAX_FILE_SIZE = 40 * 1024; // 40 KB

// kolory statusow; pozostale statusy (bledy) sa czerwone
const STATUS_COLORS = {
  ok: "#4CAF50",           // zielony
  wrong_answer: "#dedc4a", // zolty
  skipped: "#8a97aa",      // szary (tylko pojedyncze testy)
};
const ERROR_COLOR = "#fa6060";

// znaczek i opis testu; pozostale statusy dostaja "✗"
const TEST_ICONS = { ok: "✓", skipped: "–" };
const TEST_STATUS_TEXT = {
  ok: "zaliczony",
  wrong_answer: "niepoprawny wynik",
  skipped: "pominięty",
  compile_error: "błąd kompilacji",
  runtime_error: "błąd wykonania",
  timeout: "przekroczono limit czasu",
  memory_limit: "przekroczono limit pamięci",
  output_limit: "za dużo danych na wyjściu",
  server_error: "błąd serwera",
};

// losowe id przegladarki (localStorage) - backend przypisuje do niego kontener,
// dzieki czemu kolejne uruchomienia sa szybsze
function getRunSessionId() {
  let id = localStorage.getItem("runSessionId");

  // brak id albo zly format - nowe id z 16 losowych bajtow (32 znaki hex)
  if (!id || !/^[0-9a-f]{32}$/.test(id)) {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    id = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    localStorage.setItem("runSessionId", id);
  }

  return id;
}

// edytor kodu z panelami wyniku i bledow; bez exerciseId dziala jako piaskownica
// solutions = { python: "kod", ... } - wczesniejsze rozwiazania uzytkownika
// onSolved(language, code) - wywolywane po zaliczeniu wszystkich testow
export default function CodeRunner({ exerciseId = "", exerciseTitle = "", solutions = {}, onSolved }) {
  const defaultCode = exerciseId ? EXERCISE_CODE : SANDBOX_CODE;

  const [language, setLanguage] = useState("python");
  const [code, setCode] = useState(defaultCode.python);
  const [result, setResult] = useState(null); // ostatnia odpowiedz z /run
  const [stderr, setStderr] = useState("");
  const [loading, setLoading] = useState(false);

  // zmiana jezyka i kodu czysci wynik poprzedniego programu
  function changeLanguage(newLanguage, newCode) {
    setLanguage(newLanguage);
    setCode(newCode);
    setResult(null);
    setStderr("");
  }

  async function handleFileUpload(e) {
    const file = e.target.files[0];
    e.target.value = ""; // pozwala wczytac ten sam plik ponownie

    if (!file) return; // uzytkownik zamknal okno bez wybierania pliku

    const extension = file.name.split(".").pop().toLowerCase();
    const fileLanguage = EXTENSION_TO_LANGUAGE[extension];

    if (!fileLanguage) {
      setStderr("Nieobsługiwany typ pliku. Dozwolone: .py, .java, .cpp");
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setStderr("Plik jest za duży (maksymalnie 40 KB)");
      return;
    }

    changeLanguage(fileLanguage, await file.text());
  }

  async function runCode() {
    setLoading(true);
    setResult(null);
    setStderr("");

    try {
      const data = await request("/run", {
        method: "POST",
        headers: { "X-Run-Session": getRunSessionId() },
        body: { code, language, exerciseid: exerciseId },
      });

      setResult(data);
      setStderr(data.stderr || "");

      if (exerciseId && data.status === "ok") {
        onSolved(language, code);
      }
    } catch (err) {
      // brak polaczenia, blad serwera albo limit zapytan - komunikat jako czerwony status
      setResult({ status: "error", message: err.message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="main-layout">
      <section className="panel left-panel">
        <div className="panel-header">
          <h2>{exerciseTitle || "Kod Programu"}</h2>

          <div className="controls">
            <select
              className="language-select"
              value={language}
              disabled={loading}
              onChange={(e) => changeLanguage(e.target.value, defaultCode[e.target.value])}
            >
              <option value="python">Python</option>
              <option value="java">Java</option>
              <option value="cpp">C++</option>
            </select>

            {solutions[language] && (
              <button className="upload-button" onClick={() => setCode(solutions[language])} disabled={loading}>
                Moje rozwiązanie
              </button>
            )}

            {/* klikniecie w label otwiera ukryty input z wyborem pliku */}
            <label className="upload-button">
              Wczytaj plik
              <input type="file" accept=".py,.java,.cpp" onChange={handleFileUpload} disabled={loading} hidden />
            </label>

            <button className="run-button" onClick={runCode} disabled={loading}>
              {loading ? "Uruchamianie..." : "Uruchom"}
            </button>
          </div>
        </div>

        <div className="editor-wrapper">
          <Editor
            height="100%"
            theme="vs-dark"
            language={language}
            value={code}
            onChange={(value) => setCode(value || "")}
            options={{
              minimap: { enabled: false },
              fontSize: 14,
              automaticLayout: true,
              scrollBeyondLastLine: false,
              // kolko myszy przewija tez strone
              scrollbar: {
                alwaysConsumeMouseWheel: false,
                consumeMouseWheelIfScrollbarIsNeeded: false,
              },
            }}
          />
        </div>
      </section>

      <section className="right-column">
        <div className="panel output-panel">
          <div className="panel-header">
            <h2>Wynik Programu</h2>
          </div>
          <pre className="output-area">
            {result && <RunResult result={result} isExercise={Boolean(exerciseId)} />}
          </pre>
        </div>

        <div className="panel error-panel">
          <div className="panel-header">
            <h2>Błędy</h2>
          </div>
          <pre className="error-area">{stderr}</pre>
        </div>
      </section>
    </main>
  );
}

// zawartosc panelu "Wynik Programu"
function RunResult({ result, isExercise }) {
  return (
    <>
      {/* linia statusu (+ kod wyjscia przy bledzie wykonania w piaskownicy) */}
      <div style={{ fontWeight: "bold", marginBottom: "10px", color: STATUS_COLORS[result.status] || ERROR_COLOR }}>
        {result.message || "Nieznany błąd"}
        {result.status === "runtime_error" && !isExercise && ` (kod wyjścia: ${result.exitCode})`}

        {result.status !== "ok" && result.stderr && (
          <div style={{ fontWeight: "normal", color: "#8a97aa" }}>Szczegóły w panelu „Błędy” poniżej.</div>
        )}
      </div>

      {/* piaskownica: wyjscie programu, zadanie: lista testow */}
      {!isExercise && result.stdout}

      {isExercise && (result.tests || []).map((test, i) => (
        <TestResult key={i} test={test} />
      ))}
    </>
  );
}

// jeden test zadania w rozwijanym <details>; niezaliczone sa rozwiniete
function TestResult({ test }) {
  const color = STATUS_COLORS[test.status] || ERROR_COLOR;
  const failed = test.status !== "ok" && test.status !== "skipped";

  return (
    <details open={failed} style={{ marginTop: "8px", borderTop: "1px solid #333", paddingTop: "6px" }}>
      <summary style={{ cursor: "pointer", fontWeight: "bold", color }}>
        {TEST_ICONS[test.status] || "✗"} {test.label} – {TEST_STATUS_TEXT[test.status] || test.status}
        {test.status === "runtime_error" && ` (kod wyjścia: ${test.exitCode})`}
      </summary>

      <div style={{ marginTop: "6px", fontWeight: "bold", color: "#d94ade" }}>DANE WEJŚCIOWE:</div>
      <div>{test.input}</div>

      {/* pominiety test nie byl uruchomiony */}
      {test.status !== "skipped" && (
        <>
          <div style={{ marginTop: "10px", fontWeight: "bold", color: "#dedc4a" }}>STDOUT:</div>
          <div>{test.stdout || "(brak)"}</div>
        </>
      )}

      <div style={{ marginTop: "10px", fontWeight: "bold", color: "#60a5fa" }}>OCZEKIWANY WYNIK:</div>
      <div>{test.expected}</div>
    </details>
  );
}
