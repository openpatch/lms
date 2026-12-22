import type { GameSpec, StageRoundData } from "../framework";

export type Kind = "number" | "word" | "knight" | "cargo" | "putt" | "bits";

/** The course: nine holes, roughly easiest first. [id, kind, par, seconds] */
export const holes: [string, Kind, number, number][] = [
  ["warmup", "number", 3, 90],
  ["minigolf", "putt", 3, 120],
  ["letters", "word", 4, 150],
  ["jump", "knight", 5, 180],
  ["bits", "bits", 4, 150],
  ["delivery", "cargo", 5, 240],
  ["calculator", "number", 7, 210],
  ["bunker", "putt", 5, 180],
  ["final", "cargo", 9, 330],
];

/** Lowest and highest par a kind can generate puzzles for. */
export const parRange: Record<Kind, [number, number]> = {
  number: [3, 9],
  word: [3, 7],
  knight: [3, 9],
  cargo: [3, 9],
  putt: [2, 6],
  bits: [3, 7],
};

export const golfSpec: GameSpec = {
  id: "golf",
  titleKey: "games.golf.title",
  descriptionKey: "games.golf.description",
  category: "cs",
  grades: ["9", "10", "EF", "Q1", "Q2"],
  icon: "flag",
  color: "pink",
  status: "live",
  minPlayers: 1,
  maxPlayers: 50,
  stages: holes.map(([id, kind, par, duration]) => ({
    id,
    nameKey: "games.golf.holes." + id,
    summaryKey: "games.golf." + kind + ".summary",
    rulesKey: "games.golf." + kind + ".rules",
    settings: [
      {
        type: "range",
        key: "duration",
        labelKey: "settings.duration",
        min: 30,
        max: 600,
        step: 30,
        default: duration,
        unit: "s",
      },
      {
        type: "range",
        key: "par",
        labelKey: "games.golf.par",
        min: parRange[kind][0],
        max: parRange[kind][1],
        step: 1,
        default: par,
      },
      {
        type: "range",
        key: "bonus",
        labelKey: "games.golf.rarity",
        min: 0,
        max: 30,
        step: 5,
        default: 20,
        unitKey: "game.pts",
      },
      // The knight's star counter gives par away, so it has no secret to keep.
      ...(kind === "knight"
        ? []
        : [
            {
              type: "toggle" as const,
              key: "showPar",
              labelKey: "games.golf.showPar",
              default: true,
            },
          ]),
    ],
  })),
};

export interface Puzzle {
  kind: Kind;
  start: string;
  goal: string;
  par: number;
}
export interface GolfRound extends Puzzle {
  solution?: string;
  /** Par is kept from the players until the round is over. */
  hidden?: boolean;
  best: Record<string, string>;
  record?: number;
  unique?: boolean;
}
export const limit = 40;

// --- Knight ----------------------------------------------------------------

export const squares = Array.from(
  { length: 36 },
  (_, i) => "ABCDEF"[i % 6] + (6 - Math.floor(i / 6)),
);
export function jumps(from: string) {
  return squares.filter(
    (to) =>
      Math.abs(
        (from.charCodeAt(0) - to.charCodeAt(0)) *
          (Number(from[1]) - Number(to[1])),
      ) === 2,
  );
}

// --- Putt ------------------------------------------------------------------
// A square green, row by row: "." grass, "#" wall, "s" sand, "H" hole,
// "O" ball on grass, "B" ball in a bunker. The ball rolls until a wall or the
// edge stops it; sand stops it on the sand; rolling over the hole sinks it,
// which leaves no "H" on the green.

export const green = 7;
export const directions: Record<string, [number, number]> = {
  UP: [0, -1],
  DOWN: [0, 1],
  LEFT: [-1, 0],
  RIGHT: [1, 0],
};

function roll(state: string, op: string): string | undefined {
  const d = directions[op];
  if (!d || !state.includes("H")) return;
  const size = Math.round(Math.sqrt(state.length));
  const cells = [...state];
  const from = cells.findIndex((c) => c === "O" || c === "B");
  if (from < 0) return;
  let x = from % size;
  let y = Math.floor(from / size);
  cells[from] = cells[from] === "B" ? "s" : ".";
  for (;;) {
    const nx = x + d[0];
    const ny = y + d[1];
    if (nx < 0 || ny < 0 || nx >= size || ny >= size) break;
    const cell = cells[ny * size + nx];
    if (cell === "#") break;
    x = nx;
    y = ny;
    if (cell === "H" || cell === "s") break;
  }
  const at = y * size + x;
  cells[at] = cells[at] === "s" ? "B" : "O";
  return cells.join("");
}

// --- Bits ------------------------------------------------------------------

export function byte(bits: string) {
  return parseInt(bits, 2);
}

// --- All kinds -------------------------------------------------------------

export const commands = {
  number: ["+1", "-1", "*2", "*3", "/2", "NEG"],
  word: ["LEFT", "RIGHT", "SWAP", "REV"],
  cargo: ["QS", "SQ", "QQ", "QL", "SL", "LQ", "FIRST", "NEXT"],
  putt: ["UP", "DOWN", "LEFT", "RIGHT"],
  bits: ["SHL", "SHR", "NOT", "INC"],
};

/** A translation-safe key for an operation: "+1" → "plus1". */
export function opKey(op: string) {
  return op
    .replace("+", "plus")
    .replace("-", "minus")
    .replace("*", "times")
    .replace("/", "div")
    .toLowerCase();
}

// Cargo encodes queue (front first), stack (top first), and list split at its cursor.
export function step(
  kind: Kind,
  state: string,
  op: string,
): string | undefined {
  switch (kind) {
    case "number": {
      const n = Number(state);
      const next = [n + 1, n - 1, n * 2, n * 3, n / 2, -n][
        commands.number.indexOf(op)
      ];
      return Number.isInteger(next) && Math.abs(next) <= 999
        ? String(next)
        : undefined;
    }
    case "word":
      switch (op) {
        case "LEFT":
          return state.slice(1) + state[0];
        case "RIGHT":
          return state.slice(-1) + state.slice(0, -1);
        case "SWAP":
          return state[1] + state[0] + state.slice(2);
        case "REV":
          return [...state].reverse().join("");
      }
      return;
    case "bits":
      switch (op) {
        case "SHL":
          return state.slice(1) + "0";
        case "SHR":
          return "0" + state.slice(0, -1);
        case "NOT":
          return [...state].map((b) => (b === "1" ? "0" : "1")).join("");
        case "INC":
          return ((byte(state) + 1) % 256).toString(2).padStart(8, "0");
      }
      return;
    case "putt":
      return roll(state, op);
    case "knight": {
      const [from, ...stars] = state.split(" ");
      if (jumps(from).includes(op))
        return [op, ...stars.filter((s) => s !== op)].join(" ");
      return;
    }
    case "cargo": {
      const [q, s, l, r] = state.split("/");
      switch (op) {
        case "QS":
          if (q) return [q.slice(1), q[0] + s, l, r].join("/");
          break;
        case "SQ":
          if (s) return [q + s[0], s.slice(1), l, r].join("/");
          break;
        case "QQ":
          if (q) return [q.slice(1) + q[0], s, l, r].join("/");
          break;
        case "QL":
          if (q) return [q.slice(1), s, l + q[0], r].join("/");
          break;
        case "SL":
          if (s) return [q, s.slice(1), l + s[0], r].join("/");
          break;
        case "LQ":
          if (r) return [q + r[0], s, l, r.slice(1)].join("/");
          break;
        case "FIRST":
          if (l || r) return [q, s, "", l + r].join("/");
          break;
        case "NEXT":
          if (r) return [q, s, l + r[0], r.slice(1)].join("/");
          break;
      }
    }
  }
}

export function solved(p: Puzzle, state: string) {
  if (p.kind === "knight") return !state.includes(" ");
  if (p.kind === "putt") return !state.includes("H");
  return state === p.goal;
}
/**
 * The stroke, counted from 1, after which a state comes back that the program
 * was already in, or 0 if there is none. Such a program wastes strokes — a
 * putt into the wall next to the ball, `FIRST` with the cursor at the start —
 * and is not accepted: padding a par program with one would make it unique
 * for free.
 */
export function repeated(states: string[]) {
  const seen = new Set<string>();
  for (let i = 0; i < states.length; i++) {
    if (seen.has(states[i])) return i;
    seen.add(states[i]);
  }
  return 0;
}
export function trace(p: Puzzle, ops: string[]) {
  const states = [p.start];
  for (const op of ops) {
    const next = step(p.kind, states[states.length - 1], op);
    if (next === undefined) break;
    states.push(next);
  }
  return states;
}

/**
 * Splits a program the way the server reads it. The number commands may be
 * written the way they are shown — `·2`, `×2`, `:2`, `÷2`, `−1`, `·(−1)` —
 * or the way they are typed, `*2`, `/2`, `-1`, `NEG`; both mean the same.
 */
export function parse(code: string) {
  return code.trim()
    ? code
        .trim()
        .split(/\s+/)
        .map((token) => {
          const op = token
            .replace(/[×·⋅]/g, "*")
            .replace(/[:÷]/g, "/")
            .replace(/[−–]/g, "-")
            .toUpperCase();
          return op === "*(-1)" ? "NEG" : op;
        })
    : [];
}

/**
 * The golf name of a result: "par", "bogey", "double" or "over" (with the
 * number of strokes over par). Par is the shortest possible program, so a
 * result is never under it.
 */
export function term(strokes: number, par: number) {
  const over = strokes - par;
  return {
    over,
    name:
      over <= 0 ? "par" : over === 1 ? "bogey" : over === 2 ? "double" : "over",
  };
}

/**
 * Whether par is kept secret right now. Read from the settings rather than
 * the round data, so the host trying the hole out, whose device holds par,
 * plays it the way the class will.
 */
export function parHidden(data: StageRoundData) {
  return data.settings.showPar === false && !data.finished;
}

/** Points for a solution nobody else submitted, as the round is set up. */
export function uniqueBonus(settings: StageRoundData["settings"]) {
  return Math.max(0, Math.min(30, Number(settings.bonus) || 0));
}

/**
 * Par is worth 100 − bonus, each stroke over costs 12 (never below 30), and a
 * program nobody else has at the end adds the bonus. At the default of 20 a
 * unique program one stroke over par (88) beats a shared one at par (80):
 * finding your own way is worth a stroke, not two.
 */
export function golfScore(data: StageRoundData, id: string) {
  const g = data.extra as unknown as GolfRound;
  const program = g.best[id];
  if (!program) return 0;
  const unique =
    g.unique ?? Object.values(g.best).filter((s) => s === program).length === 1;
  const bonus = uniqueBonus(data.settings);
  return (
    Math.max(30, 100 - bonus - 12 * (program.split(" ").length - g.par)) +
    (unique ? bonus : 0)
  );
}
