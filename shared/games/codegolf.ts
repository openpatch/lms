import type { GameSpec, StageRoundData } from "../framework";

/** One run of a program: what goes into `main` and what has to come out. */
export interface GolfTest {
  args: string[];
  expected: string;
}

export interface CodeHole {
  id: string;
  /** Default round length in seconds. */
  seconds: number;
  /** The working program everybody starts from. */
  start: string;
  tests: GolfTest[];
}

const lines = (...values: (string | number)[]) => values.join("\n");

/**
 * The course, shortest start program first, so every round hands out a longer
 * one than the round before, whichever holes the host picks. The first few are
 * short enough for everybody to find something to cut.
 *
 * Programs take their input from `args`, with at least two tests each, so
 * printing a fixed answer does not get through; the very first one has no
 * input and only prints. The short solutions live in server/games/codegolf.ts,
 * out of the client bundle.
 */
export const codeHoles: CodeHole[] = [
  {
    id: "twolines",
    seconds: 120,
    start: `void main() {
    IO.println("Hallo");
    IO.println("Golf");
}`,
    tests: [{ args: [], expected: lines("Hallo", "Golf") }],
  },
  {
    id: "greeting",
    seconds: 120,
    start: `void main(String[] args) {
    String name = args[0];
    IO.println("Hallo " + name);
}`,
    tests: [
      { args: ["Ada"], expected: "Hallo Ada" },
      { args: ["Alan"], expected: "Hallo Alan" },
    ],
  },
  {
    id: "counting",
    seconds: 180,
    start: `void main(String[] args) {
    int limit = Integer.parseInt(args[0]);
    for (int i = 1; i <= limit; i++) {
        IO.println(i);
    }
}`,
    tests: [
      { args: ["3"], expected: lines(1, 2, 3) },
      { args: ["12"], expected: lines(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12) },
    ],
  },
  {
    id: "sum",
    seconds: 240,
    start: `void main(String[] args) {
    int limit = Integer.parseInt(args[0]);
    int sum = 0;
    for (int i = 1; i <= limit; i++) {
        sum = sum + i;
    }
    IO.println(sum);
}`,
    tests: [
      { args: ["4"], expected: "10" },
      { args: ["100"], expected: "5050" },
    ],
  },
  {
    id: "reverse",
    seconds: 240,
    start: `void main(String[] args) {
    String word = args[0];
    String result = "";
    for (int i = word.length() - 1; i >= 0; i--) {
        result = result + word.charAt(i);
    }
    IO.println(result);
}`,
    tests: [
      { args: ["Lager"], expected: "regaL" },
      { args: ["Informatik"], expected: "kitamrofnI" },
    ],
  },
  {
    id: "hello",
    seconds: 240,
    start: `void main(String[] args) {
    // Printing
    IO.println("Hello, World!");

    // Looping
    for (var i = 0; i < 10; i++)
        IO.println(i);

    // Accessing arguments
    for (var arg : args)
        IO.println(arg);
}`,
    tests: [
      { args: [], expected: lines("Hello, World!", 0, 1, 2, 3, 4, 5, 6, 7, 8, 9) },
      {
        args: ["Java", "Golf"],
        expected: lines("Hello, World!", 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, "Java", "Golf"),
      },
    ],
  },
  {
    id: "digits",
    seconds: 300,
    start: `void main(String[] args) {
    int number = Integer.parseInt(args[0]);
    int sum = 0;
    while (number > 0) {
        int digit = number % 10;
        sum = sum + digit;
        number = number / 10;
    }
    IO.println(sum);
}`,
    tests: [
      { args: ["4711"], expected: "13" },
      { args: ["90210"], expected: "12" },
      { args: ["7"], expected: "7" },
    ],
  },
  {
    id: "divisors",
    seconds: 300,
    start: `void main(String[] args) {
    int number = Integer.parseInt(args[0]);
    int divisor = 1;
    while (divisor <= number) {
        if (number % divisor == 0) {
            IO.println(divisor);
        }
        divisor = divisor + 1;
    }
}`,
    tests: [
      { args: ["12"], expected: lines(1, 2, 3, 4, 6, 12) },
      { args: ["13"], expected: lines(1, 13) },
      { args: ["28"], expected: lines(1, 2, 4, 7, 14, 28) },
    ],
  },
  {
    id: "fibonacci",
    seconds: 360,
    start: `void main(String[] args) {
    int count = Integer.parseInt(args[0]);
    int current = 0;
    int next = 1;
    for (int i = 0; i < count; i++) {
        IO.println(current);
        int sum = current + next;
        current = next;
        next = sum;
    }
}`,
    tests: [
      { args: ["3"], expected: lines(0, 1, 1) },
      { args: ["10"], expected: lines(0, 1, 1, 2, 3, 5, 8, 13, 21, 34) },
    ],
  },
  {
    id: "maximum",
    seconds: 300,
    start: `void main(String[] args) {
    int maximum = Integer.parseInt(args[0]);
    for (int i = 1; i < args.length; i++) {
        int number = Integer.parseInt(args[i]);
        if (number > maximum) {
            maximum = number;
        }
    }
    IO.println(maximum);
}`,
    tests: [
      { args: ["3", "12", "9"], expected: "12" },
      { args: ["-8", "-3", "-5"], expected: "-3" },
      { args: ["42"], expected: "42" },
    ],
  },
  {
    id: "triangle",
    seconds: 300,
    start: `void main(String[] args) {
    int height = Integer.parseInt(args[0]);
    for (int row = 1; row <= height; row++) {
        String line = "";
        for (int column = 0; column < row; column++) {
            line = line + "*";
        }
        IO.println(line);
    }
}`,
    tests: [
      { args: ["3"], expected: lines("*", "**", "***") },
      { args: ["6"], expected: lines("*", "**", "***", "****", "*****", "******") },
    ],
  },
  {
    id: "leap",
    seconds: 300,
    start: `void main(String[] args) {
    int year = Integer.parseInt(args[0]);
    boolean leap = false;
    if (year % 400 == 0) {
        leap = true;
    } else if (year % 100 == 0) {
        leap = false;
    } else if (year % 4 == 0) {
        leap = true;
    }
    IO.println(leap);
}`,
    tests: [
      { args: ["2024"], expected: "true" },
      { args: ["2023"], expected: "false" },
      { args: ["1900"], expected: "false" },
      { args: ["2000"], expected: "true" },
    ],
  },
  {
    id: "collatz",
    seconds: 300,
    start: `void main(String[] args) {
    int number = Integer.parseInt(args[0]);
    IO.println(number);
    while (number != 1) {
        if (number % 2 == 0) {
            number = number / 2;
        } else {
            number = 3 * number + 1;
        }
        IO.println(number);
    }
}`,
    tests: [
      { args: ["6"], expected: lines(6, 3, 10, 5, 16, 8, 4, 2, 1) },
      { args: ["8"], expected: lines(8, 4, 2, 1) },
      { args: ["1"], expected: "1" },
    ],
  },
  {
    id: "binary",
    seconds: 300,
    start: `void main(String[] args) {
    int number = Integer.parseInt(args[0]);
    String bits = "";
    while (number > 0) {
        if (number % 2 == 0) {
            bits = "0" + bits;
        } else {
            bits = "1" + bits;
        }
        number = number / 2;
    }
    IO.println(bits);
}`,
    tests: [
      { args: ["10"], expected: "1010" },
      { args: ["255"], expected: "11111111" },
      { args: ["64"], expected: "1000000" },
    ],
  },
  {
    id: "gcd",
    seconds: 360,
    start: `int gcd(int a, int b) {
    while (a != b) {
        if (a > b) {
            a = a - b;
        } else {
            b = b - a;
        }
    }
    return a;
}

void main(String[] args) {
    int first = Integer.parseInt(args[0]);
    int second = Integer.parseInt(args[1]);
    IO.println(gcd(first, second));
}`,
    tests: [
      { args: ["12", "18"], expected: "6" },
      { args: ["35", "14"], expected: "7" },
      { args: ["9", "4"], expected: "1" },
    ],
  },
  {
    id: "vowels",
    seconds: 300,
    start: `void main(String[] args) {
    String word = args[0];
    int count = 0;
    for (int i = 0; i < word.length(); i++) {
        char letter = word.charAt(i);
        if (letter == 'a' || letter == 'e' || letter == 'i' || letter == 'o' || letter == 'u') {
            count = count + 1;
        }
    }
    IO.println(count);
}`,
    tests: [
      { args: ["informatik"], expected: "4" },
      { args: ["rhythmus"], expected: "1" },
      { args: ["banane"], expected: "3" },
    ],
  },
  {
    id: "palindrome",
    seconds: 300,
    start: `void main(String[] args) {
    String word = args[0];
    boolean palindrome = true;
    int left = 0;
    int right = word.length() - 1;
    while (left < right) {
        if (word.charAt(left) != word.charAt(right)) {
            palindrome = false;
        }
        left = left + 1;
        right = right - 1;
    }
    IO.println(palindrome);
}`,
    tests: [
      { args: ["rentner"], expected: "true" },
      { args: ["anna"], expected: "true" },
      { args: ["java"], expected: "false" },
    ],
  },
  {
    id: "primes",
    seconds: 420,
    start: `boolean isPrime(int number) {
    for (int divisor = 2; divisor < number; divisor++) {
        if (number % divisor == 0) {
            return false;
        }
    }
    return true;
}

void main(String[] args) {
    int limit = Integer.parseInt(args[0]);
    for (int i = 2; i <= limit; i++) {
        if (isPrime(i)) {
            IO.println(i);
        }
    }
}`,
    tests: [
      { args: ["7"], expected: lines(2, 3, 5, 7) },
      { args: ["30"], expected: lines(2, 3, 5, 7, 11, 13, 17, 19, 23, 29) },
    ],
  },
  {
    id: "caesar",
    seconds: 360,
    start: `void main(String[] args) {
    String text = args[0];
    int shift = Integer.parseInt(args[1]);
    String result = "";
    for (int i = 0; i < text.length(); i++) {
        int position = text.charAt(i) - 'A';
        int shifted = (position + shift) % 26;
        char letter = (char) (shifted + 'A');
        result = result + letter;
    }
    IO.println(result);
}`,
    tests: [
      { args: ["CAESAR", "3"], expected: "FDHVDU" },
      { args: ["XYZ", "5"], expected: "CDE" },
      { args: ["JAVA", "0"], expected: "JAVA" },
    ],
  },
  {
    id: "fizzbuzz",
    seconds: 360,
    start: `void main(String[] args) {
    int limit = Integer.parseInt(args[0]);
    for (int i = 1; i <= limit; i++) {
        if (i % 3 == 0 && i % 5 == 0) {
            IO.println("FizzBuzz");
        } else if (i % 3 == 0) {
            IO.println("Fizz");
        } else if (i % 5 == 0) {
            IO.println("Buzz");
        } else {
            IO.println(i);
        }
    }
}`,
    tests: [
      { args: ["5"], expected: lines(1, 2, "Fizz", 4, "Buzz") },
      {
        args: ["16"],
        expected: lines(
          1, 2, "Fizz", 4, "Buzz", "Fizz", 7, 8, "Fizz", "Buzz", 11, "Fizz", 13, 14, "FizzBuzz", 16,
        ),
      },
    ],
  },
  {
    id: "chess",
    seconds: 360,
    start: `void main(String[] args) {
    int size = Integer.parseInt(args[0]);
    for (int row = 0; row < size; row++) {
        String line = "";
        for (int column = 0; column < size; column++) {
            if ((row + column) % 2 == 0) {
                line = line + "#";
            } else {
                line = line + ".";
            }
        }
        IO.println(line);
    }
}`,
    tests: [
      { args: ["3"], expected: lines("#.#", ".#.", "#.#") },
      { args: ["4"], expected: lines("#.#.", ".#.#", "#.#.", ".#.#") },
    ],
  },
  {
    id: "runs",
    seconds: 420,
    start: `void main(String[] args) {
    String text = args[0];
    String result = "";
    int count = 1;
    for (int i = 0; i < text.length(); i++) {
        char letter = text.charAt(i);
        if (i + 1 < text.length() && text.charAt(i + 1) == letter) {
            count = count + 1;
        } else {
            result = result + letter + count;
            count = 1;
        }
    }
    IO.println(result);
}`,
    tests: [
      { args: ["aaabcc"], expected: "a3b1c2" },
      { args: ["zzzzzz"], expected: "z6" },
      { args: ["abba"], expected: "a1b2a1" },
    ],
  },
];

/** Ready-made selections; the first is what a new lobby starts with. */
const sets: Record<string, string[]> = {
  starter: ["twolines", "greeting", "counting", "sum", "reverse", "hello"],
  quick: ["twolines", "counting", "sum"],
  strings: ["greeting", "reverse", "triangle", "palindrome", "caesar"],
  numbers: ["sum", "digits", "divisors", "collatz", "binary"],
  conditions: ["counting", "maximum", "leap", "fizzbuzz"],
  challenge: ["gcd", "primes", "chess", "runs"],
  mixed: ["twolines", "counting", "reverse", "triangle", "leap", "binary", "fizzbuzz", "runs"],
};

export const codegolfSpec: GameSpec = {
  id: "codegolf",
  titleKey: "games.codegolf.title",
  descriptionKey: "games.codegolf.description",
  category: "cs",
  grades: ["EF", "Q1", "Q2"],
  icon: "scissors",
  color: "brown",
  status: "live",
  minPlayers: 1,
  maxPlayers: 50,
  sets: Object.entries(sets).map(([id, stages]) => ({
    id,
    nameKey: `games.codegolf.sets.${id}.name`,
    summaryKey: `games.codegolf.sets.${id}.summary`,
    stages,
  })),
  stages: codeHoles.map(({ id, seconds }) => ({
    id,
    nameKey: `games.codegolf.holes.${id}.name`,
    summaryKey: `games.codegolf.holes.${id}.summary`,
    rulesKey: "games.codegolf.rules",
    settings: [
      {
        type: "range",
        key: "duration",
        labelKey: "settings.duration",
        min: 60,
        max: 900,
        step: 30,
        default: seconds,
        unit: "s",
      },
    ],
  })),
};

/** What a round keeps in `extra`. */
export interface CodeGolfRound {
  hole: string;
  /** Length of our short solution, as something to aim for. Not proven
   *  shortest, and no part of the score. The solution stays on the server. */
  par: number;
  /** Shortest accepted program per player. */
  best: Record<string, string>;
  /** Shortest length in the class, which the points are measured against. */
  record?: number;
}

export function holeOf(round: CodeGolfRound): CodeHole {
  return codeHoles.find((hole) => hole.id === round.hole) ?? codeHoles[0];
}

/** Longest program taken; the longest start program is well under it. */
export const MAX_CODE = 2000;

/** A program as it is counted and kept: no space around it, one kind of newline. */
export function clean(code: string): string {
  return code.replace(/\r\n?/g, "\n").trim();
}

/** Every character counts, spaces and line breaks included. */
export function size(code: string): number {
  return [...clean(code)].length;
}

// --- Reading a program -------------------------------------------------------

const TOKEN =
  /\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|"""[\s\S]*?(?:"""|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|[A-Za-z_$][\w$]*|\d[\w.]*|\s+|\+\+|--|[=!<>]=|[\s\S]/g;

const isBlank = (token: string) => /^(\s|\/\/|\/\*)/.test(token);

function tokens(code: string): string[] {
  return (code.match(TOKEN) ?? []).filter((token) => !isBlank(token));
}

export type RuleError = "main" | "println" | "textBlock" | "compare" | "uninitialised" | "forTernary";

const PRIMITIVES = new Set(["int", "long", "double", "float", "char", "short", "byte", "boolean"]);

/**
 * Where the Online-IDE's compiler takes something Java does not, or gives it
 * another meaning, a shorter program would win by not being Java. These are
 * the cases a golfer runs into, turned down with a reason of their own:
 *
 * - statements without a `main`, and `println` without its `IO`
 * - text blocks, whose last line the compiler drops
 * - `==` next to a string literal, which the compiler answers by content
 * - a local variable read before it has a value, which it takes for 0. Read
 *   off the text: the next mention after the declaration has to assign it.
 *
 * One is the other way round, Java the compiler misreads: any `:` before the
 * first `)` of a `for` header makes it a for-each loop, a `?:` included. Its
 * own message about that helps nobody.
 */
export function ruleError(code: string): RuleError | null {
  const list = tokens(code);
  if (!list.some((token, i) => token === "void" && list[i + 1] === "main" && list[i + 2] === "("))
    return "main";
  let braces = 0;
  let parens = 0;
  for (let i = 0; i < list.length; i++) {
    const token = list[i];
    if (token === "{") braces++;
    else if (token === "}") braces--;
    else if (token === "(") parens++;
    else if (token === ")") parens--;
    else if (token.startsWith('"""')) return "textBlock";
    else if (token === "for") {
      const end = list.findIndex((at, j) => j > i && /^[){}]$/.test(at));
      const header = list.slice(i, end);
      if (header.includes("?") && header.includes(":")) return "forTernary";
    }
    else if ((token === "println" || token === "print") && list[i + 1] === "(" && list[i - 1] !== ".")
      return "println";
    else if (
      (token === "==" || token === "!=") &&
      (list[i - 1]?.startsWith('"') || list[i + 1]?.startsWith('"'))
    )
      return "compare";
    else if (braces > 0 && (PRIMITIVES.has(token) || token === "String")) {
      // Walk the declarators of `int a=1,b,c=f(2,3);`.
      let depth = 0;
      for (let j = i + 1; j < list.length; j++) {
        const at = list[j];
        if (depth === 0 && (at === ";" || at === ":" || at === ")")) break;
        if (at === "(" || at === "[" || at === "{") depth++;
        else if (at === ")" || at === "]" || at === "}") depth--;
        else if (
          depth === 0 &&
          (j === i + 1 || list[j - 1] === ",") &&
          /^[A-Za-z_$]/.test(at) &&
          (list[j + 1] === "," || list[j + 1] === ";")
        ) {
          const next = list.indexOf(at, j + 1);
          if (next >= 0 && list[next + 1] !== "=") return "uninitialised";
        }
      }
    }
  }
  return null;
}

/** A program made ready to run, and the way back to the player's own columns. */
export interface Harness {
  source: string;
  /** A position in `source` as one in the player's program, or null outside it. */
  locate(line: number, column: number): { line: number; column: number } | null;
}

/**
 * The program with a call of its `main` behind it — the compiler has no other
 * way to hand over `args`, and calls no `main` at all next to a field.
 *
 * It also reads `"a" +1` as a string followed by the number +1, so a sign in
 * front of a digit gets a space. `locate` takes those back out.
 */
export function harness(code: string, args: string[]): Harness {
  let source = "";
  let line = 1;
  let column = 1;
  const inserted: { line: number; column: number }[] = [];
  const parts = code.match(TOKEN) ?? [];
  parts.forEach((part, i) => {
    source += part;
    const rows = part.split("\n");
    line += rows.length - 1;
    column = rows.length > 1 ? rows[rows.length - 1].length + 1 : column + part.length;
    if ((part === "+" || part === "-") && /^\d/.test(parts[i + 1] ?? "")) {
      inserted.push({ line, column });
      source += " ";
      column++;
    }
  });
  const list = tokens(code);
  const main = list.findIndex((token, i) => token === "main" && list[i - 1] === "void");
  const parameters = list.slice(main + 2, list.indexOf(")", main));
  const values = args.map((arg) => JSON.stringify(arg)).join(",");
  // Nothing, `String... a` — which it only takes one by one — or `String[] a`.
  const call =
    parameters.length === 0 ? "" : parameters.includes(".") ? values : `new String[]{${values}}`;
  const last = line;
  return {
    source: `${source}\nmain(${call});`,
    locate(atLine, atColumn) {
      if (atLine > last) return null;
      const before = inserted.filter((p) => p.line === atLine && p.column < atColumn).length;
      return { line: atLine, column: atColumn - before };
    },
  };
}

/** Compares outputs without caring about space at the end of a line or of the text. */
export function sameOutput(actual: string, expected: string): boolean {
  const normal = (text: string) => text.replace(/[ \t\r]+$/gm, "").trimEnd();
  return normal(actual) === normal(expected);
}

// --- Scoring -----------------------------------------------------------------

/**
 * How much was cut from the start program, as a share of what the shortest
 * program in the class cut, out of 100. Only the shortest gets the full 100:
 * a program one character longer would round up to it, and stops at 99.
 */
export function sizePoints(length: number, start: number, shortest: number): number {
  if (length >= start) return 0;
  if (length <= shortest) return 100;
  return Math.max(1, Math.min(99, Math.round((100 * (start - length)) / (start - shortest))));
}

/** Goes down again while the round runs, whenever somebody finds a shorter one. */
export function codeGolfScore(data: StageRoundData, playerId: string): number {
  const round = data.extra as unknown as CodeGolfRound;
  const program = round.best?.[playerId];
  if (!program) return 0;
  const length = size(program);
  return sizePoints(length, size(holeOf(round).start), round.record ?? length);
}
