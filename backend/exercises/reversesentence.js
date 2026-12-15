function rand(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

const WORDS = [
  "ala", "ma", "kota", "pies", "lubi", "biega", "dom", "las",
  "samochod", "droga", "miasto", "szkola", "ogrod", "ptak",
  "niebo", "morze", "gora", "rzeka", "czlowiek", "czas"
];

function solve(args) {
  return args.trim().split(" ").reverse().join(" ");
}

module.exports = {
  id: "reverse-sentence",
  title: "Odwrócone zdanie",
  difficulty: "easy",
  description: "Napisz funkcję odwracającą kolejność słów w zdaniu.",
  longdescription: 
  `Napisz funkcję main() która odwraca kolejność wyrazów w zdaniu.

Dane wejściowe: string w postaci zdania, np. "ala ma kota"

Dane wyjściowe: string z odwróconą kolejnością wyrazów, np. "kota ma ala"

Wyrazy są oddzielone pojedynczą spacją.

Dane wejściowe są podawane poprzez pierwszy stdin (pierwsze wypisanie z buforu wejściowego).
Dane wyjściowe są podawane przez ostatni stdout.`,

  solve,

  generateInputOutput: () => {
    // losowa długość 12–18
    const length = rand(12, 18);

    // tasowanie
    const shuffled = [...WORDS].sort(() => Math.random() - 0.5);

    // unikalne słowa
    const args = shuffled.slice(0, length).join(" ");

    return { args, expected: solve(args) };
  },
};
