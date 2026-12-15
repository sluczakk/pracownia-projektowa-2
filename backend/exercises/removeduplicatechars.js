const LETTERS = "abcdefghijklmnopqrstuvwxyz";
function rand(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function solve(args) {
  const seen = new Set();
  let result = "";

  for (const char of args.trim()) {
    if (!seen.has(char)) {
      seen.add(char);
      result += char;
    }
  }

  return result;
}

function randomLetter() {
  return LETTERS[rand(0, LETTERS.length - 1)];
}

module.exports = {
  id: "remove-duplicate-characters",
  title: "Usuń duplikaty znaków",
  difficulty: "medium",
  description: "Napisz funkcję która usuwa powtarzające się znaki z napisu.",
  longdescription: 
  `Napisz funkcję main() która usuwa powtarzające się znaki z napisu, zachowując kolejność ich pierwszego wystąpienia.

Dane wejściowe: string w postaci tekstu, np. "banana"

Dane wyjściowe: string bez duplikatów znaków, np. "ban"

Usuwamy wszystkie kolejne wystąpienia znaku, pozostawiając tylko pierwsze.

Przykład:
"banana" -> "ban"
"abcabc" -> "abc"

Zakładamy, że tekst składa się tylko z małych liter alfabetu łacińskiego (a-z).

Dane wejściowe są podawane poprzez pierwszy stdin (pierwsze wypisanie z buforu wejściowego).
Dane wyjściowe są podawane przez ostatni stdout.`,

  solve,

  generateInputOutput: () => {
    let args = "";
    for (let i = rand(35, 54); i > 0; i--) args += randomLetter();

    return { args, expected: solve(args) };
  },
};
