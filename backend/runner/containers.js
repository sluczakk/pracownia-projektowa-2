const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { promisify } = require("util");
const { execFile } = require("child_process");

const execFileAsync = promisify(execFile);

// uruchamia polecenie docker, np. docker(["rm", "-f", "nazwa"]); rzuca blad, gdy sie nie uda
function docker(args, options) {
  return execFileAsync("docker", args, options);
}

// FOLDER DO PRZECHOWYWANIA TYMCZASOWYCH PLIKOW Z KODEM UZYTKOWNIKA 
// Backend sam dziala w kontenerze, ale katalogi montuje Docker hosta (backend nie ma własnego dockera)
// wiec potrzebujemy dwoch sciezek do tego samego folderu:
// tempCodeFolderBACKEND - widziana przez backend, 
// tempCodeFolderDOCKER - widziana przez Dockera hosta
const tempCodeFolderBACKEND = path.join(__dirname, "..", "temp"); // w kontenerze: /app/temp
const tempCodeFolderDOCKER = process.env.HOST_TEMP_PATH || tempCodeFolderBACKEND; // ustawiana w docker-compose

// ======== jezyki ========
// sourceFile - nazwa pliku z kodem uzytkownika
// image      - obraz Dockera: na serwerze pelna nazwa ze zmiennej z docker-compose-vm.yml,
//              lokalnie krotka nazwa budowana przez docker-compose.dev.yml
// run        - kompilacja i uruchomienie (kod wyjscia 100 = blad kompilacji)
// rerun      - kolejne testy: bez kompilacji, skompilowany program zostal w /tmp
const LANGUAGES = {
  python: {
    sourceFile: "main.py",
    image: process.env.PYTHON_IMAGE || "runcode-python",
    run: "python -S -B /opt/run.py",
    rerun: "python -S -B /opt/run.py", // run.py i tak kompiluje kod w locie
  },
  java: {
    sourceFile: "Main.java",
    image: process.env.JAVA_IMAGE || "runcode-java",
    // skompiluj Main.java i zapisz wynik (Main.class) w /tmp; opcje -J i -g:none przyspieszaja kompilacje
    // -XX:SharedArchiveFile: wczytuje klasy kompilatora z gotowego archiwum, zamiast ładować je od zera przy każdym uruchomieniu
    // -XX:TieredStopAtLevel=1: używa tylko szybkiego, prostego JIT.
    // -XX:UseSerialGC: włącza najprostsze sprzątanie pamięci, na jednym wątku. Szybciej startuje i zużywa mniej zasobów.
    // jesli kompilacja sie nie uda, zakoncz z kodem 100 (dla backendu = blad kompilacji)
    // uruchom klase Main z folderu /tmp (-Xint = bez JIT, szybszy start krotkich programow)
    run: "javac -J-XX:SharedArchiveFile=/opt/cds/javac.jsa -J-XX:TieredStopAtLevel=1 -J-XX:+UseSerialGC -d /tmp Main.java || exit 100; java -Xint -cp /tmp Main",
    rerun: "java -Xint -cp /tmp Main", // uruchomienie programu dla kolejnych danych (zeby nie kompilowac znowu)
  },
  cpp: {
    sourceFile: "main.cpp",
    image: process.env.CPP_IMAGE || "runcode-cpp",
    // skompiluj main.cpp z optymalizacja (o2) i zapisz program w /tmp/main
    // jesli sie nie uda exit z kodem 100 jako informacja dla backendu
    // uruchom program w /tmp/main
    run: "g++ main.cpp -O2 -o /tmp/main || exit 100; /tmp/main", 
    rerun: "/tmp/main",
  },
};

// ======== tworzenie i usuwanie kontenerow ========

const WARM_LABEL = "rce-warm=1"; // etykieta, po ktorej sprzatamy stare kontenery

// tworzy kontener, ktory czeka na kod, kod uruchamiamy w nim przez "docker exec"
// zwraca { name, dir }: nazwe kontenera i katalog widoczny w nim jako /app
async function createContainer(language) {
  const name = `warm-${language}-${crypto.randomUUID()}`; // unikalna nazwa dla kontenera
  const slot = { name, dir: path.join(tempCodeFolderBACKEND, name) }; // jak sie nazywa kontener i gdzie ma folder
  const hostDir = path.join(tempCodeFolderDOCKER, name).replace(/\\/g, "/"); // folder kontenera

  fs.mkdirSync(slot.dir, { recursive: true });

  // uruchamiamy kontener i podpinamy do niego unikalny dla niego folder
  try {
    await docker([
      "run", "-d",
      "--name", name,
      "--label", WARM_LABEL,

      // ograniczenia bezpieczenstwa
      "--network", "none", // brak sieci
      "--memory", "256m", // limit ram 256mb
      "--cpus", "2", // maksymalnie 2 rdzenie procesora
      "--security-opt", "no-new-privileges", // blokada zwiększania uprawnień
      "--pids-limit", "64", // limit 64 procesow/watkow
      "--cap-drop", "ALL", // odebranie wszystkich specjalnych uprawnien administratora
      "--read-only", // system plikow tylko do odczytu
      "--tmpfs", "/tmp:rw,exec,nosuid,nodev,size=64m", // jedyne miejsce do zapisu: max 64 MB w pamieci RAM

      "-v", `${hostDir}:/app:ro`, // katalog z kodem użytkownika, tylko do odczytu

      LANGUAGES[language].image,
      "sleep", "infinity", // kontener czeka na kod 
    ]);
    return slot;
  } catch (err) {
    await removeContainer(slot);
    throw err;
  }
}

// usuwa kontener razem z katalogiem; bledy ignorujemy (np. kontener juz nie istnieje)
async function removeContainer(slot) {
  await docker(["rm", "-f", slot.name]).catch(() => {}); // usuwanie kontenera
  await fs.promises.rm(slot.dir, { recursive: true, force: true }).catch(() => {}); // usuwa folder kontenera razem z plikiem z kodem użytkownika
}

// przy starcie serwera: sprzatamy pozostalosci po poprzednim uruchomieniu
async function cleanupContainers() {
  try {
    // pobieramy z dockera wszystkie kontenery do uruchamiania kodu
    const { stdout } = await docker(["ps", "-a", "--filter", `label=${WARM_LABEL}`, "--format", "{{.Names}}"]); 

    // usuwamy kazdy
    for (const name of stdout.split("\n").filter(Boolean)) { // boolean zeby nie bylo pustego stringa
      await removeContainer({ name, dir: path.join(tempCodeFolderBACKEND, name) });
    }
  } catch (err) {
    console.error("Nie udalo sie posprzatac starych kontenerow:", err.message);
  }
}

module.exports = { LANGUAGES, createContainer, removeContainer, cleanupContainers };
