const LETTERS = "abcdefghijklmnopqrstuvwxyz";
function rand(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
// tasowanie Fishera-Yatesa (zwraca nowa tablice)
function shuffled(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(0, i);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// najdluzszy palindrom; przy remisie ostatni (zaczynajacy sie najpozniej)
function longestPalindromeLast(s) {
  let bestStart = 0;
  let bestLen = 1;

  function expand(left, right) {
    while (left >= 0 && right < s.length && s[left] === s[right]) {
      const currLen = right - left + 1;

      if (currLen > bestLen || (currLen === bestLen && left > bestStart)) {
        bestLen = currLen;
        bestStart = left;
      }

      left--;
      right++;
    }
  }

  for (let i = 0; i < s.length; i++) {
    expand(i, i);
    expand(i, i + 1);
  }

  return { length: bestLen, palindrome: s.slice(bestStart, bestStart + bestLen) };
}

function solve(args) {
  const res = longestPalindromeLast(args.trim());
  return `${res.length} ${res.palindrome}`;
}

// losowy palindrom o podanej dlugosci z podanych liter
function randomPalindrome(alphabet, length) {
  const half = [];
  for (let i = 0; i < Math.floor(length / 2); i++) half.push(alphabet[rand(0, alphabet.length - 1)]);
  const middle = length % 2 === 1 ? [alphabet[rand(0, alphabet.length - 1)]] : [];
  return [...half, ...middle, ...[...half].reverse()].join("");
}

module.exports = {
  id: "palindromic-substring-length",
  title: "Długość najdłuższego palindromu",
  difficulty: "hard",
  description: "Znajdź długość najdłuższego fragmentu tekstu, który jest palindromem.",
  longdescription: 
  `Napisz funkcję main() która znajduje najdłuższy podciąg spójny będący palindromem oraz jego długość.

Dane wejściowe: string w postaci tekstu, np. "babad"

Dane wyjściowe: string w postaci "<długość> <palindrom>", np. "3 aba"

Jeżeli istnieje kilka palindromów o tej samej maksymalnej długości, należy zwrócić ostatni z nich (ten, który zaczyna się najpóźniej w tekście).

Palindrom to tekst, który czytany wspak jest identyczny.

Przykłady:
"babad" -> "3 aba"
("bab" i "aba" mają długość 3, ale "aba" występuje później)

"cbbd" -> "2 bb"

"racecar" -> "7 racecar"

Zakładamy, że tekst składa się tylko z małych liter alfabetu łacińskiego (a-z).

Dane wejściowe są podawane poprzez pierwszy stdin (pierwsze wypisanie z buforu wejściowego).
Dane wyjściowe są podawane przez ostatni stdout.`,

  solve,

  generateInputOutput: () => {
    const length = rand(35, 58);

    // generujemy losowy tekst jako tablicę
    const arr = [];
    for (let i = 0; i < length; i++) {
      arr.push(LETTERS[rand(0, LETTERS.length - 1)]);
    }

    // minimalny palindrom o dlugosci 3
    const mid = rand(0, length - 3);
    const c = LETTERS[rand(0, LETTERS.length - 1)];
    arr[mid] = c;
    arr[mid + 1] = LETTERS[rand(0, LETTERS.length - 1)];
    arr[mid + 2] = c;

    const args = arr.join("");
    return { args, expected: solve(args) };
  },

  // losowane przypadki brzegowe
  // litery "wypelnienia" sa rozne od siebie i od liter palindromow,
  // wiec nie tworza dluzszych palindromow
  edgeCases: [
    {
      label: "cały tekst jest palindromem",
      generate: () => randomPalindrome(LETTERS, rand(10, 30)),
    },
    {
      label: "palindrom parzystej długości",
      generate: () => {
        const letters = shuffled(LETTERS.split(""));
        const palindrome = randomPalindrome(letters.slice(0, 3), 2 * rand(3, 5));
        const filler = letters.slice(3);
        const before = rand(3, 8);
        const after = rand(3, 8);
        return filler.slice(0, before).join("") + palindrome + filler.slice(before, before + after).join("");
      },
    },
    {
      label: "brak palindromu dłuższego niż 1 znak (wynik: ostatnia litera)",
      generate: () => shuffled(LETTERS.split("")).slice(0, rand(10, 26)).join(""),
    },
    {
      label: "dwa palindromy tej samej długości (wynik: ostatni)",
      generate: () => {
        const letters = shuffled(LETTERS.split(""));
        const length = rand(4, 7);
        const first = randomPalindrome(letters.slice(0, 3), length);
        const second = randomPalindrome(letters.slice(3, 6), length);
        const filler = letters.slice(6);
        const a = rand(2, 5);
        const b = rand(2, 5);
        const c = rand(2, 5);
        return (
          filler.slice(0, a).join("") + first +
          filler.slice(a, a + b).join("") + second +
          filler.slice(a + b, a + b + c).join("")
        );
      },
    },
  ],
};
