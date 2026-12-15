function rand(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function solve(args) {
  const [a, b] = args.trim().split(/\s+/).map(Number);
  return `${a + b}`;
}

module.exports = {
  id: "sum-two-numbers",
  title: "Suma dwóch liczb",
  difficulty: "easy",
  description: "Napisz funkcję wypisującą sumę dwóch liczb.",
  longdescription: 
  `Napisz funkcję main() która wypisuje sumę dwóch liczb całkowitych jako string.
Dane wejściowe: string w postaci "<liczba1> <liczba2>" np. "2 8"
Dane wyjściowe: string w postaci "<suma>", np "10"

Dane wejściowe są podawane poprzez pierwszy stdin (pierwsze wypisanie z buforu wejściowego).
Dane wyjściowe są podawane przez ostatni stdout`,

  solve,

  generateInputOutput: () => {
    const args = `${rand(0, 99)} ${rand(0, 99)}`;
    return { args, expected: solve(args) };
  },
};
