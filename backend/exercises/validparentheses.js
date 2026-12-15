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

const OPENS = ["(", "[", "{"];
const CLOSES = { "(": ")", "[": "]", "{": "}" };
const PAIRS = { ")": "(", "]": "[", "}": "{" };

function isValid(str) {
  const stack = [];
  for (const char of str) {
    if (OPENS.includes(char)) {
      stack.push(char);
    } else {
      if (stack.length === 0 || stack[stack.length - 1] !== PAIRS[char]) {
        return false;
      }
      stack.pop();
    }
  }
  return stack.length === 0;
}

function solve(args) {
  return args.trim().split(" ").map((b) => (isValid(b) ? "true" : "false")).join(" ");
}

function randomOpen() {
  return OPENS[rand(0, OPENS.length - 1)];
}

function generateValidBlock() {
  const stack = [];
  let result = "";
  const length = rand(2, 6);

  for (let i = 0; i < length; i++) {
    if (stack.length === 0 || Math.random() < 0.6) {
      const open = randomOpen();
      stack.push(open);
      result += open;
    } else {
      result += CLOSES[stack.pop()];
    }
  }

  while (stack.length > 0) {
    result += CLOSES[stack.pop()];
  }

  return result;
}

// skrzyzowane nawiasy, np. "([)]" - liczba sie zgadza, kolejnosc nie
function crossedBlock() {
  const a = randomOpen();
  let b;
  do {
    b = randomOpen();
  } while (b === a);
  return `${a}${b}${CLOSES[a]}${CLOSES[b]}`;
}

module.exports = {
  id: "valid-parentheses",
  title: "Poprawne nawiasy",
  difficulty: "medium",
  description: "Sprawdź czy każdy fragment nawiasów jest poprawny.",
  longdescription: 
  `Napisz funkcję main() która sprawdza czy każdy fragment nawiasów w napisie jest poprawnie zbalansowany.

Dane wejściowe: string zawierający kilka fragmentów nawiasów oddzielonych spacjami, np. "[()] {([)}"

Dane wyjściowe: string zawierający wyniki dla każdego fragmentu ("true" lub "false") oddzielone spacjami.

Przykład:
"[()] {([)}" -> "true false"

Nawiasy są poprawne jeśli:
- każdy otwierający nawias ma odpowiadający zamykający
- nawiasy są poprawnie zagnieżdżone

Dane wejściowe są podawane poprzez pierwszy stdin (pierwsze wypisanie z buforu wejściowego).
Dane wyjściowe są podawane przez ostatni stdout.`,

  solve,

  generateInputOutput: () => {
    const brackets = ["(", ")", "[", "]", "{", "}"];
    const blocks = [];

    for (let i = rand(8, 13); i > 0; i--) {
      let block = generateValidBlock();

      // 40% szansy na popsucie
      if (Math.random() < 0.4) {
        const pos = rand(0, block.length - 1);
        block = block.slice(0, pos) + brackets[rand(0, brackets.length - 1)] + block.slice(pos + 1);
      }

      blocks.push(block);
    }

    const args = blocks.join(" ");
    return { args, expected: solve(args) };
  },

  // losowane przypadki brzegowe
  edgeCases: [
    {
      label: "zgadza się liczba nawiasów, ale nie kolejność",
      generate: () => {
        const blocks = [
          generateValidBlock().split("").reverse().join(""), // odwrocony poprawny - zaczyna sie od zamykajacego
          crossedBlock(),
          generateValidBlock(),
        ];
        for (let i = rand(2, 4); i > 0; i--) {
          const r = Math.random();
          blocks.push(r < 0.33 ? crossedBlock() : r < 0.66 ? generateValidBlock().split("").reverse().join("") : generateValidBlock());
        }
        return shuffled(blocks).join(" ");
      },
    },
    {
      label: "same nawiasy otwierające albo same zamykające",
      generate: () => {
        const blocks = [generateValidBlock()];
        for (let i = rand(2, 3); i > 0; i--) {
          let opens = "";
          let closes = "";
          for (let k = rand(1, 4); k > 0; k--) opens += randomOpen();
          for (let k = rand(1, 4); k > 0; k--) closes += CLOSES[randomOpen()];
          blocks.push(opens, closes);
        }
        return shuffled(blocks).join(" ");
      },
    },
    {
      label: "głębokie zagnieżdżenie",
      generate: () => {
        const blocks = [];
        for (let i = rand(2, 4); i > 0; i--) {
          const opens = [];
          for (let k = rand(15, 30); k > 0; k--) opens.push(randomOpen());
          const closes = [...opens].reverse().map((o) => CLOSES[o]);

          // czasem psujemy jeden zamykajacy nawias w srodku
          if (Math.random() < 0.5) {
            const pos = rand(0, closes.length - 1);
            const other = OPENS.filter((o) => CLOSES[o] !== closes[pos]);
            closes[pos] = CLOSES[other[rand(0, other.length - 1)]];
          }

          blocks.push(opens.join("") + closes.join(""));
        }
        return blocks.join(" ");
      },
    },
  ],
};
