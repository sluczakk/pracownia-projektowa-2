const { spawn } = require("child_process");

const MAX_STDOUT = 5000;  // po przekroczeniu zabijamy program (output_limit)
const MAX_STDERR = 10000; // nadmiar tylko ucinamy, zeby dlugie bledy kompilacji nadal dzialaly

// status na podstawie kodu wyjscia
function getStatus(exitCode, stderr) {
  if (exitCode === 0) return "ok";
  if (stderr.includes("Error response from daemon")) return "server_error"; // kontener nie dzialal
  if (exitCode === 100) return "compile_error"; // ustawione w poleceniach w containers.js (|| exit 100)
  if (exitCode === 125) return "server_error";  // blad samego Dockera
  if (exitCode === 137) return "memory_limit";  // proces zabity z powodu braku pamieci
  return "runtime_error";                       // program zakonczyl sie bledem
}

// jedno uruchomienie polecenia w dzialajacym kontenerze (docker exec) z podanym wejsciem
// zwraca Promise z { status, exitCode, stdout, stderr }
function runProgram({ containerName, command, input, timeLimit }) {
  return new Promise((resolve) => {
    let stdout = ""; // co program wypisal
    let stderr = ""; // bledy programu / kompilatora
    let done = false;

    const proc = spawn("docker", ["exec", "-i", containerName, "sh", "-c", command]); //

    const end = (status, exitCode = null) => {
      if (done) return; // wynik mozna zwrocic tylko raz
      done = true;
      clearTimeout(timer);
      resolve({ status, exitCode, stdout, stderr });
    };

    // przekroczony limit - zabijamy caly kontener
    const killContainer = (status) => {
      spawn("docker", ["kill", containerName]);
      end(status);
    };

    const timer = setTimeout(() => killContainer("timeout"), timeLimit);

    // program moze zakonczyc sie, zanim przeczyta dane - wtedy zapis do stdin
    // rzuca blad EPIPE, ktory bez obslugi wywalilby caly serwer
    proc.stdin.on("error", () => {});

    // wysylamy dane i zamykamy wejscie - program czytajacy input() dostanie
    // "koniec danych" zamiast czekac do timeoutu
    proc.stdin.end(input);

    proc.stdout.on("data", (data) => {
      if (done) return;
      stdout += data.toString();

      if (stdout.length > MAX_STDOUT) {
        stdout = stdout.slice(0, MAX_STDOUT);
        killContainer("output_limit");
      }
    });

    proc.stderr.on("data", (data) => {
      if (stderr.length >= MAX_STDERR) return;
      stderr = (stderr + data.toString()).slice(0, MAX_STDERR);
    });

    // nie udalo sie w ogole uruchomic polecenia docker
    proc.on("error", (err) => {
      console.error("Blad uruchamiania Dockera:", err.message);
      end("server_error");
    });

    // program sie zakonczyl
    proc.on("close", (exitCode) => {
      const status = getStatus(exitCode, stderr);
      if (status === "server_error") {
        console.error("Blad Dockera:", stderr); // pelny blad tylko w logach serwera
      }
      end(status, exitCode);
    });
  });
}

module.exports = { runProgram };
