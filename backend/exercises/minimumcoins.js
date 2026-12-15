function rand(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function minCoins(coins, amount) {
  const dp = new Array(amount + 1).fill(Infinity);
  dp[0] = 0;

  for (let i = 1; i <= amount; i++) {
    for (const coin of coins) {
      if (coin <= i && dp[i - coin] !== Infinity) {
        dp[i] = Math.min(dp[i], dp[i - coin] + 1);
      }
    }
  }

  return dp[amount] === Infinity ? -1 : dp[amount];
}

// algorytm zachlanny (zawsze najwieksza moneta) - nie zawsze daje dobry wynik
function greedyCoins(coins, amount) {
  let count = 0;
  for (const coin of [...coins].sort((a, b) => b - a)) {
    count += Math.floor(amount / coin);
    amount %= coin;
  }
  return amount === 0 ? count : -1;
}

function solve(args) {
  return args
    .split(",")
    .map((c) => {
      const [coins, amount] = c.split("|");
      return minCoins(coins.trim().split(/\s+/).map(Number), Number(amount.trim()));
    })
    .join(" ");
}

// count roznych monet z przedzialu [min, max], posortowane rosnaco
function randomCoins(count, min = 1, max = 9) {
  const coins = [];
  while (coins.length < count) {
    const coin = rand(min, max);
    if (!coins.includes(coin)) coins.push(coin);
  }
  return coins.sort((a, b) => a - b);
}

module.exports = {
  id: "minimum-number-of-coins",
  title: "Minimalna liczba monet",
  difficulty: "hard",
  description: "Znajdź minimalną liczbę monet potrzebną do uzyskania danej kwoty.",
  longdescription: 
  `Napisz funkcję main() która dla wielu przypadków znajduje minimalną liczbę monet potrzebną do uzyskania podanej kwoty.

Dane wejściowe: string zawierający kilka przypadków w postaci:
"<monety> | <kwota>", oddzielonych przecinkami

Przykład:
"1 2 5 | 11, 2 | 3, 1 3 4 | 6"

Dane wyjściowe: string zawierający wyniki dla każdego przypadku (minimalna liczba monet lub -1), oddzielone spacjami.

Przykład:
"1 2 5 | 11, 2 | 3, 1 3 4 | 6" -> "3 -1 2"

Zasady:
- można używać każdej monety dowolną liczbę razy
- jeśli nie da się uzyskać kwoty, zwróć "-1"

Dane wejściowe są podawane poprzez pierwszy stdin (pierwsze wypisanie z buforu wejściowego).
Dane wyjściowe są podawane przez ostatni stdout.`,

  solve,

  generateInputOutput: () => {
    const inputs = [];

    // 1. gwarantowany przypadek bez rozwiązania
    const badCoin = rand(2, 6);
    const badAmount = badCoin * rand(1, 5) + 1; // niepodzielne
    inputs.push(`${badCoin} | ${badAmount}`);

    // 2. reszta przypadków normalna
    for (let k = rand(5, 7) - 1; k > 0; k--) {
      inputs.push(`${randomCoins(rand(2, 5)).join(" ")} | ${rand(1, 25)}`);
    }

    const args = inputs.join(", ");
    return { args, expected: solve(args) };
  },

  // losowane przypadki brzegowe
  edgeCases: [
    {
      label: "kwota równa 0",
      generate: () => `${randomCoins(rand(2, 5)).join(" ")} | 0`,
    },
    {
      label: "kwota mniejsza od najmniejszej monety",
      generate: () => {
        const cases = [];
        for (let k = rand(2, 3); k > 0; k--) {
          const coins = randomCoins(rand(2, 4), 4, 9);
          cases.push(`${coins.join(" ")} | ${rand(1, coins[0] - 1)}`);
        }
        return cases.join(", ");
      },
    },
    {
      label: "algorytm zachłanny daje zły wynik",
      generate: () => {
        const cases = [];
        while (cases.length < 3) {
          const coins = randomCoins(rand(2, 5));
          const amount = rand(5, 30);
          if (greedyCoins(coins, amount) !== minCoins(coins, amount)) {
            cases.push(`${coins.join(" ")} | ${amount}`);
          }
        }
        return cases.join(", ");
      },
    },
    {
      label: "duża kwota (wymaga programowania dynamicznego)",
      generate: () => `${randomCoins(rand(3, 5), 2, 20).join(" ")} | ${rand(500, 1000)}`,
    },
  ],
};
