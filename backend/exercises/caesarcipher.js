const LETTERS = "abcdefghijklmnopqrstuvwxyz";
function rand(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function solve(args) {
  const input = args.trim();
  const sep = input.lastIndexOf(" ");
  const text = input.slice(0, sep);
  const shift = Number(input.slice(sep + 1));

  let encrypted = "";
  for (const char of text) {
    encrypted += LETTERS[(LETTERS.indexOf(char) + shift) % 26];
  }
  return encrypted;
}

function randomText(alphabet, minLength, maxLength) {
  let text = "";
  for (let i = rand(minLength, maxLength); i > 0; i--) text += alphabet[rand(0, alphabet.length - 1)];
  return text;
}

module.exports = {
  id: "caesar-cipher",
  title: "Szyfr Cezara",
  difficulty: "medium",
  description: "Napisz funkcję odwracającą kolejność słów w zdaniu.",
  longdescription: 
  `Napisz funkcję main() która szyfruje tekst za pomocą szyfru Cezara.

Dane wejściowe: string w postaci "<tekst> <przesunięcie>" np. "abc 3"

Dane wyjściowe: string zaszyfrowany poprzez przesunięcie każdej litery alfabetu o podaną liczbę pozycji.
- używamy tylko małych liter alfabetu łacińskiego (a-z)
- po przekroczeniu 'z' wracamy do 'a'

Przykład:
"abc 3" -> "def"
"xyz 2" -> "zab"

Dane wejściowe są podawane poprzez pierwszy stdin (pierwsze wypisanie z buforu wejściowego).
Dane wyjściowe są podawane przez ostatni stdout.`,

  solve,

  generateInputOutput: () => {
    const args = `${randomText(LETTERS, 10, 17)} ${rand(2, 26)}`;
    return { args, expected: solve(args) };
  },
};
