function rand(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function parse(args) {
  const [left, right] = args.split("|");
  return {
    nums: left.trim().split(/\s+/).map(Number),
    target: Number(right.trim()),
  };
}

// wszystkie pary indeksow (a < b), ktorych suma daje target
function findPairs(nums, target) {
  const pairs = [];
  for (let a = 0; a < nums.length; a++) {
    for (let b = a + 1; b < nums.length; b++) {
      if (nums[a] + nums[b] === target) pairs.push([a, b]);
    }
  }
  return pairs;
}

function solve(args) {
  const { nums, target } = parse(args);
  const [a, b] = findPairs(nums, target)[0];
  return `${a} ${b}`;
}

function randomNums(length) {
  const nums = [];
  for (let i = 0; i < length; i++) nums.push(rand(0, 29));
  return nums;
}

// losuje dane (build), dopoki nie ma dokladnie jednego rozwiazania
function generateWithUniquePair(build) {
  for (let attempt = 0; attempt < 10000; attempt++) {
    const data = build();
    if (data && findPairs(data.nums, data.target).length === 1) {
      return `${data.nums.join(" ")} | ${data.target}`;
    }
  }
  throw new Error("two-sum: nie udalo sie wygenerowac danych z jednym rozwiazaniem");
}

module.exports = {
  id: "two-sum-classic",
  title: "Two Sum",
  difficulty: "medium",
  description: "Znajdź dwie liczby, których suma daje target.",
  longdescription: 
  `Napisz funkcję main() która znajduje dwie liczby w tablicy, których suma jest równa podanej wartości.

Dane wejściowe: string w postaci "<liczby> | <target>"
gdzie liczby są oddzielone spacjami, np. "2 7 11 15 | 9"

Dane wyjściowe: string zawierający indeksy (indeks zaczyna się od 0) dwóch liczb, których suma daje target, np. "0 1"

Kolejność indeksów ma znaczenie.

Zakładamy, że:
- istnieje dokładnie jedno rozwiązanie
- nie można użyć tego samego elementu dwa razy

Dane wejściowe są podawane poprzez pierwszy stdin (pierwsze wypisanie z buforu wejściowego).
Dane wyjściowe są podawane przez ostatni stdout.`,

  solve,

  generateInputOutput: () => {
    const args = generateWithUniquePair(() => {
      const nums = randomNums(rand(15, 24));
      const i = rand(0, nums.length - 1);
      let j;
      do {
        j = rand(0, nums.length - 1);
      } while (j === i);

      return { nums, target: nums[i] + nums[j] };
    });

    return { args, expected: solve(args) };
  },

  // losowane przypadki brzegowe
  edgeCases: [
    {
      label: "para na początku i na końcu tablicy",
      generate: () =>
        generateWithUniquePair(() => {
          const nums = randomNums(rand(10, 20));
          return { nums, target: nums[0] + nums[nums.length - 1] };
        }),
    },
    {
      label: "para dwóch takich samych liczb",
      generate: () =>
        generateWithUniquePair(() => {
          const nums = randomNums(rand(10, 20));
          const i = rand(0, nums.length - 2);
          const j = rand(i + 1, nums.length - 1);
          nums[j] = nums[i];
          return { nums, target: 2 * nums[i] };
        }),
    },
    {
      label: "target to podwojona liczba z tablicy (nie wolno użyć jej dwa razy)",
      generate: () =>
        generateWithUniquePair(() => {
          const nums = randomNums(rand(10, 20));
          const x = nums[rand(0, nums.length - 1)];
          if (nums.filter((v) => v === x).length !== 1) return null; // x tylko raz
          return { nums, target: 2 * x };
        }),
    },
  ],
};
