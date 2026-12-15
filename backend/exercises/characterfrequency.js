const LETTERS = "abcdefghijklmnopqrstuvwxyz";
function rand(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function solve(args) {
  const text = args.trim();

  const freq = {};
  for (const char of text) {
    freq[char] = (freq[char] || 0) + 1;
  }

  return Object.entries(freq)
    .sort((a, b) => {
      // najpierw malejąco po liczbie
      if (b[1] !== a[1]) return b[1] - a[1];
      // potem alfabetycznie
      return a[0].localeCompare(b[0]);
    })
    .map(([char, count]) => `${char}:${count}`)
    .join(" ");
}

function randomLetter() {
  return LETTERS[rand(0, LETTERS.length - 1)];
}

module.exports = {
  id: "character-frequency",
  title: "Częstotliwość znaków",
  difficulty: "medium",
  description: "Napisz funkcję która zlicza wystąpienia każdego znaku w napisie.",
  longdescription: 
  `Napisz funkcję main() która zlicza częstotliwość występowania każdego znaku w napisie.

Dane wejściowe: string w postaci tekstu, np. "aabccc"

Dane wyjściowe: string zawierający pary "<znak>:<liczba>" posortowane malejąco według liczby wystąpień.
W przypadku remisu znaki należy sortować alfabetycznie rosnąco.
Pary są oddzielone spacjami.

Przykład:
"aabccc" -> "c:3 a:2 b:1"

Zakładamy, że tekst składa się tylko z małych liter alfabetu łacińskiego (a-z).

Dane wejściowe są podawane poprzez pierwszy stdin (pierwsze wypisanie z buforu wejściowego).
Dane wyjściowe są podawane przez ostatni stdout.`,

  solve,

  generateInputOutput: () => {
    let args = "";
    for (let i = rand(26, 45); i > 0; i--) args += randomLetter();

    return { args, expected: solve(args) };
  },
};
