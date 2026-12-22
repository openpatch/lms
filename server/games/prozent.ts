import {
  GESUCHT_OPTIONS,
  SCHAETZEN_RIGHT_WITHIN,
  SCHAETZ_FORMEN,
  type SchaetzForm,
  SCHAETZEN_ZERO_AT,
  clean,
  formatNumber,
  parseNumber,
  prozentSpec,
  type Darstellung,
  type GemischtQuestion,
  type Gesucht,
  type RechenQuestion,
  type SchaetzenQuestion,
  type UmwandelnQuestion,
} from "../../shared/games/prozent";
import { closenessPoints, speedPoints } from "../../shared/framework";
import { createStageGame, type StageHandler } from "../framework";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function randomInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function pick<T>(values: readonly T[]): T {
  return values[Math.floor(Math.random() * values.length)];
}

function shuffled<T>(values: readonly T[]): T[] {
  const copy = [...values];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** True when `value` needs no more than `decimals` places. */
function hasAtMost(value: number, decimals: number): boolean {
  return Math.abs(clean(value * 10 ** decimals) - Math.round(value * 10 ** decimals)) < 1e-6;
}

/** A number for TeX: decimal comma, thin space as group separator. */
function tex(value: number, decimals?: number): string {
  return formatNumber(value, decimals).replace(",", "{,}").replace(/ /g, "\\,").replace("−", "-");
}

/** Money: whole euros without decimals, anything else to the cent. */
function euro(value: number): string {
  return hasAtMost(value, 0) ? formatNumber(value) : formatNumber(value, 2);
}
function texEuro(value: number): string {
  return (hasAtMost(value, 0) ? tex(value) : tex(value, 2)) + "\\,\\text{€}";
}

const MONEY = 0.005;
const EXACT = 1e-6;

/** Grades a typed number against the answer, with the stage's tolerance. */
function evaluateNumber(question: RechenQuestion, answer: string, questionMs: number) {
  const expected = parseNumber(question.answer);
  const given = parseNumber(answer);
  const correct =
    expected != null && given != null && Math.abs(given - expected) <= question.tolerance + 1e-9;
  return { correct, points: correct ? speedPoints(questionMs / 1000, 2, 25) : 0 };
}

/** What a player's device gets of a computing question: no answer, no solution. */
const hideRechen = (question: RechenQuestion): RechenQuestion => ({
  ...question,
  answer: "",
  solution: "",
});

/** Draws until `make` returns something — the generators reject awkward numbers. */
function draw<T>(make: () => T | null): T {
  for (let attempt = 0; attempt < 500; attempt++) {
    const result = make();
    if (result) return result;
  }
  throw new Error("prozent: no question found in 500 attempts");
}

/**
 * A round's questions, none of them asked twice. `make` draws the question
 * with the given id; a draw whose `key` was already used is drawn again.
 */
function distinct<T>(count: number, make: (id: number) => T, key: (question: T) => string): T[] {
  const used = new Set<string>();
  return Array.from({ length: count }, (_, id) => {
    const question = draw(() => {
      const candidate = make(id);
      return used.has(key(candidate)) ? null : candidate;
    });
    used.add(key(question));
    return question;
  });
}

/** Two sentences are the same question when text and numbers agree. */
const sentenceKey = (question: { textKey: string; params: Record<string, string> }): string =>
  question.textKey + JSON.stringify(question.params);

// ---------------------------------------------------------------------------
// The three Grundaufgaben: one sentence per context, numbers drawn to fit
// ---------------------------------------------------------------------------

/** Prozentsätze a class in year 7 is meant to handle (EdM 7, 2.1–2.3). */
const SAETZE = [2, 4, 5, 8, 10, 12, 15, 20, 25, 30, 35, 40, 45, 50, 60, 75, 80];

interface Context {
  key: string;
  icon: string;
  /** Possible Grundwerte. */
  grund: number[];
  /** Unit of G and W in the sentence. */
  unit: string;
  /** Whether W has to be a whole number (people, pages) or may have cents/decimals. */
  whole: boolean;
}

/** The situations of the three Grundaufgaben — the same ones the hyperbook uses. */
const CONTEXTS: Record<Gesucht, Context[]> = {
  p: [
    {
      key: "rad",
      icon: "wheel",
      grund: [20, 25, 40, 50, 80, 120, 150, 200],
      unit: "",
      whole: true,
    },
    { key: "muesli", icon: "bowl", grund: [200, 250, 400, 500, 750], unit: "g", whole: true },
    {
      key: "handy",
      icon: "money",
      grund: [120, 180, 240, 300, 360, 400, 480],
      unit: "€",
      whole: true,
    },
    { key: "akku", icon: "bolt", grund: [3000, 4000, 4500, 5000], unit: "mAh", whole: true },
  ],
  W: [
    {
      key: "fahrrad",
      icon: "money",
      grund: [160, 240, 320, 360, 480, 600, 750],
      unit: "€",
      whole: false,
    },
    { key: "lose", icon: "cards", grund: [200, 300, 400, 500, 800, 1000], unit: "", whole: true },
    { key: "saft", icon: "coffee", grund: [200, 250, 500, 750, 1000], unit: "ml", whole: false },
    { key: "bus", icon: "car", grund: [240, 360, 480, 600, 720, 900], unit: "", whole: true },
  ],
  G: [
    { key: "akku", icon: "bolt", grund: [3000, 4000, 4500, 5000], unit: "mAh", whole: true },
    { key: "buch", icon: "stack", grund: [120, 160, 200, 240, 280, 320], unit: "", whole: true },
    {
      key: "rabatt",
      icon: "money",
      grund: [40, 60, 80, 120, 150, 200, 250],
      unit: "€",
      whole: false,
    },
    { key: "rad", icon: "wheel", grund: [400, 500, 600, 800, 900, 1200], unit: "", whole: true },
  ],
};

interface Grundaufgabe {
  context: Context;
  gesucht: Gesucht;
  G: number;
  p: number;
  W: number;
}

function grundaufgabe(gesucht: Gesucht): Grundaufgabe {
  return draw(() => {
    const context = pick(CONTEXTS[gesucht]);
    const G = pick(context.grund);
    const p = pick(SAETZE);
    const W = clean((G * p) / 100);
    if (context.whole ? !hasAtMost(W, 0) : !hasAtMost(W, 2)) return null;
    if (W === 0 || W === G) return null;
    return { context, gesucht, G, p, W };
  });
}

/** The sentence's numbers, formatted: G and W in the context's unit, p bare. */
function paramsOf(task: Grundaufgabe): Record<string, string> {
  const money = task.context.unit === "€";
  return {
    g: money ? euro(task.G) : formatNumber(task.G),
    w: money ? euro(task.W) : formatNumber(task.W),
    p: formatNumber(task.p),
  };
}

function textKeyOf(task: Grundaufgabe): string {
  const kind = { p: "satz", W: "wert", G: "grund" }[task.gesucht];
  return `games.prozent.texts.${kind}.${task.context.key}`;
}

function grundaufgabeQuestion(gesucht: Gesucht, id: number): RechenQuestion {
  const task = grundaufgabe(gesucht);
  const { G, p, W } = task;
  const u =
    task.context.unit === "€"
      ? "\\,\\text{€}"
      : task.context.unit
        ? `\\,\\text{${task.context.unit}}`
        : "";
  const num = (v: number) => (task.context.unit === "€" ? texEuro(v) : tex(v) + u);
  let answer: string;
  let unit: string;
  let solution: string;
  if (gesucht === "p") {
    answer = formatNumber(p);
    unit = "%";
    solution = `p\\,\\% = \\frac{W}{G} = \\frac{${num(W)}}{${num(G)}} = ${tex(p / 100)} = ${tex(p)}\\,\\%`;
  } else if (gesucht === "W") {
    answer = task.context.unit === "€" ? euro(W) : formatNumber(W);
    unit = task.context.unit;
    solution = `W = G \\cdot p\\,\\% = ${num(G)} \\cdot ${tex(p / 100)} = ${num(W)}`;
  } else {
    answer = task.context.unit === "€" ? euro(G) : formatNumber(G);
    unit = task.context.unit;
    solution = `G = \\frac{W}{p\\,\\%} = \\frac{${num(W)}}{${tex(p / 100)}} = ${num(G)}`;
  }
  return {
    id,
    icon: task.context.icon,
    textKey: textKeyOf(task),
    params: paramsOf(task),
    unit,
    answer,
    tolerance: task.context.unit === "€" ? MONEY : EXACT,
    solution,
  };
}

const grundaufgabeStage = (id: string, gesucht: Gesucht): StageHandler<RechenQuestion> => ({
  id,
  forPlayer: hideRechen,
  createQuestions({ settings }) {
    return distinct(
      Number(settings.questionsPerRound),
      (id) => grundaufgabeQuestion(gesucht, id),
      sentenceKey,
    );
  },
  evaluate: (question, answer, { questionMs }) => evaluateNumber(question, answer, questionMs),
});

// ---------------------------------------------------------------------------
// gemischt — which of G, W and p % is the sentence asking for?
// ---------------------------------------------------------------------------

const gemischtStage: StageHandler<GemischtQuestion> = {
  id: "gemischt",
  forPlayer: (question) => ({ ...question, answer: "" }),
  createQuestions({ settings }) {
    const count = Number(settings.questionsPerRound);
    // Every kind turns up, then the rest at random, all shuffled.
    const kinds = shuffled([
      ...GESUCHT_OPTIONS,
      ...Array.from({ length: Math.max(0, count - 3) }, () => pick(GESUCHT_OPTIONS)),
    ]).slice(0, count);
    return distinct<GemischtQuestion>(
      count,
      (id) => {
        const task = grundaufgabe(kinds[id]);
        return {
          id,
          icon: task.context.icon,
          textKey: textKeyOf(task),
          params: paramsOf(task),
          answer: kinds[id],
        };
      },
      sentenceKey,
    );
  },
  evaluate(question, answer, { questionMs }) {
    const correct = GESUCHT_OPTIONS[Number(answer)] === question.answer;
    return { correct, points: correct ? speedPoints(questionMs / 1000, 3, 30) : 0 };
  },
};

// ---------------------------------------------------------------------------
// schaetzen — the coloured share of a picture
// ---------------------------------------------------------------------------

function readFormen(value: unknown): SchaetzForm[] {
  const list = Array.isArray(value)
    ? value.filter((v): v is SchaetzForm => (SCHAETZ_FORMEN as readonly string[]).includes(v))
    : [];
  return list.length > 0 ? list : [...SCHAETZ_FORMEN];
}

/** One picture of a form, with a share that suits it. */
function schaetzQuestion(form: SchaetzForm, id: number): SchaetzenQuestion {
  const seed = randomInt(1, 1_000_000);
  if (form === "punkte") {
    const total = pick([20, 24, 25, 30, 40, 48, 50, 60, 80]);
    const marked = randomInt(1, total - 1);
    return { id, form, seed, total, marked, percent: clean((marked / total) * 100, 1) };
  }
  if (form === "rechteck") {
    // Sides in tenths of the square, so the share is a whole number of
    // percent; never a full side, or the rectangle is just a strip again.
    const width = randomInt(2, 9) * 10;
    const height = randomInt(2, 9) * 10;
    return { id, form, seed, width, height, percent: (width * height) / 100 };
  }
  // The Hunderterquadrat colours whole cells; the others take any whole percentage.
  return { id, form, seed, percent: randomInt(3, 97) };
}

const schaetzenStage: StageHandler<SchaetzenQuestion> = {
  id: "schaetzen",
  // The picture is the question: drawing it needs the share, so the share goes
  // to the device. What is hidden is the number — the stage draws the picture and
  // only prints the percentage once the question is answered.
  forPlayer: (question) => question,
  createQuestions({ settings }) {
    const count = Number(settings.questionsPerRound);
    const chosen = readFormen(settings.formen);
    // Every chosen form in turn, shuffled anew each pass, so a round mixes the pictures.
    const forms: SchaetzForm[] = [];
    while (forms.length < count) forms.push(...shuffled(chosen));
    const used: number[] = [];
    return forms.slice(0, count).map((form, id) => {
      const question = draw(() => {
        const candidate = schaetzQuestion(form, id);
        // No two shares alike in one round, and none at the very ends.
        if (candidate.percent < 3 || candidate.percent > 97) return null;
        return used.some((u) => Math.abs(u - candidate.percent) < 4) ? null : candidate;
      });
      used.push(question.percent);
      return question;
    });
  },
  evaluate(question, answer) {
    const estimate = parseNumber(answer);
    if (estimate == null) return { correct: false, points: 0 };
    const off = Math.abs(estimate - question.percent);
    return {
      correct: off <= SCHAETZEN_RIGHT_WITHIN,
      points: Math.round(closenessPoints(off, SCHAETZEN_ZERO_AT)),
    };
  },
};

// ---------------------------------------------------------------------------
// umwandeln — Bruch, Dezimalzahl, Prozent
// ---------------------------------------------------------------------------

/** Values with a short Bruch, a short Dezimalzahl and a whole or half Prozentsatz. */
const WERTE: [number, number][] = [
  [1, 2],
  [1, 4],
  [3, 4],
  [1, 5],
  [2, 5],
  [3, 5],
  [4, 5],
  [1, 10],
  [3, 10],
  [7, 10],
  [9, 10],
  [1, 20],
  [3, 20],
  [7, 20],
  [1, 25],
  [6, 25],
  [1, 50],
  [1, 100],
  [7, 100],
  [1, 8],
  [3, 8],
  [3, 2],
];

function inForm(n: number, d: number, kind: Darstellung): string {
  const value = n / d;
  if (kind === "bruch") return `\\frac{${n}}{${d}}`;
  if (kind === "dezimal") return tex(value);
  return `${tex(value * 100)}\\,\\%`;
}

/** Typical slips with one value: the digits run together, the comma one place off. */
function slips(n: number, d: number, kind: Darstellung): string[] {
  const value = n / d;
  const out: string[] = [];
  if (kind === "prozent") {
    out.push(`${tex(value * 10)}\\,\\%`, `${tex(value * 1000)}\\,\\%`);
    if (d < 100) out.push(`${n}${d}\\,\\%`);
  } else if (kind === "dezimal") {
    out.push(tex(value * 10), tex(value / 10));
    if (d < 100) out.push(`${n}{,}${d}`);
  } else {
    out.push(`\\frac{${d}}{${n}}`, `\\frac{${n}}{${d * 10}}`);
  }
  return out;
}

const umwandelnStage: StageHandler<UmwandelnQuestion> = {
  id: "umwandeln",
  forPlayer: (question) => ({ ...question, answerIndex: -1 }),
  createQuestions({ settings }) {
    const kinds: Darstellung[] = ["bruch", "dezimal", "prozent"];
    const make = (id: number): UmwandelnQuestion => {
      const [n, d] = pick(WERTE);
      const givenKind = pick(kinds);
      const targetKind = pick(kinds.filter((k) => k !== givenKind));
      const right = inForm(n, d, targetKind);
      const wrong = new Set<string>();
      for (const slip of shuffled(slips(n, d, targetKind))) {
        if (wrong.size < 2 && slip !== right) wrong.add(slip);
      }
      for (const [n2, d2] of shuffled(WERTE)) {
        if (wrong.size >= 3) break;
        const other = inForm(n2, d2, targetKind);
        if (n2 * d !== n * d2 && other !== right) wrong.add(other);
      }
      const options = shuffled([right, ...wrong]);
      return {
        id,
        given: inForm(n, d, givenKind),
        givenKind,
        targetKind,
        options,
        answerIndex: options.indexOf(right),
      };
    };
    // One value may come back in another form, but not as the same question.
    return distinct(
      Number(settings.questionsPerRound),
      make,
      (question) => question.given + question.targetKind,
    );
  },
  evaluate(question, answer, { questionMs }) {
    const correct = Number(answer) === question.answerIndex;
    return { correct, points: correct ? speedPoints(questionMs / 1000, 3, 30) : 0 };
  },
};

// ---------------------------------------------------------------------------
// aenderung — Wachstumsfaktor, neuer Wert, alter Wert, two changes in a row
// ---------------------------------------------------------------------------

type AenderungKind = "faktor" | "neu" | "alt" | "kette";

function aenderungQuestion(kind: AenderungKind, id: number): RechenQuestion {
  const up = Math.random() < 0.5;
  const base = { id, unit: "€", tolerance: MONEY };
  if (kind === "faktor") {
    const p = pick([2, 3, 5, 8, 10, 12, 15, 20, 25, 30, 40, 50]);
    const q = up ? 1 + p / 100 : 1 - p / 100;
    return {
      ...base,
      icon: up ? "percent" : "money",
      textKey: `games.prozent.texts.aenderung.faktor_${up ? "plus" : "minus"}`,
      params: { p: formatNumber(p) },
      unit: "",
      answer: formatNumber(q),
      tolerance: EXACT,
      solution: `q = 1 ${up ? "+" : "-"} ${tex(p / 100)} = ${tex(q)}`,
    };
  }
  if (kind === "neu") {
    const G = up ? pick([400, 500, 600, 750, 800, 900]) : pick([40, 60, 80, 90, 120, 150]);
    const p = up ? pick([2, 3, 4, 5, 10, 12, 15]) : pick([10, 15, 20, 25, 30, 35, 40]);
    const q = up ? 1 + p / 100 : 1 - p / 100;
    const neu = clean(G * q);
    return {
      ...base,
      icon: up ? "percent" : "money",
      textKey: `games.prozent.texts.aenderung.neu_${up ? "plus" : "minus"}`,
      params: { g: euro(G), p: formatNumber(p) },
      answer: euro(neu),
      solution: `${texEuro(G)} \\cdot ${tex(q)} = ${texEuro(neu)}`,
    };
  }
  if (kind === "alt") {
    const G = up ? pick([30, 40, 50, 60, 80]) : pick([20, 30, 40, 50, 60, 80]);
    const p = up ? pick([5, 10, 20, 25]) : pick([10, 20, 25, 30, 40, 50]);
    const q = up ? 1 + p / 100 : 1 - p / 100;
    const W = clean(G * q);
    return {
      ...base,
      icon: up ? "percent" : "money",
      textKey: `games.prozent.texts.aenderung.alt_${up ? "plus" : "minus"}`,
      params: { w: euro(W), p: formatNumber(p) },
      answer: euro(G),
      solution: `${texEuro(W)} : ${tex(q)} = ${texEuro(G)}`,
    };
  }
  const G = pick([100, 200, 300, 400, 500]);
  const p1 = pick([10, 20, 25, 50]);
  const p2 = pick([10, 20, 25, 50]);
  const end = clean(G * (1 + p1 / 100) * (1 - p2 / 100));
  return {
    ...base,
    icon: "percent",
    textKey: "games.prozent.texts.aenderung.kette",
    params: { g: euro(G), p1: formatNumber(p1), p2: formatNumber(p2) },
    answer: euro(end),
    solution: `${texEuro(G)} \\cdot ${tex(1 + p1 / 100)} \\cdot ${tex(1 - p2 / 100)} = ${texEuro(end)}`,
  };
}

const aenderungStage: StageHandler<RechenQuestion> = {
  id: "aenderung",
  forPlayer: hideRechen,
  createQuestions({ settings }) {
    const count = Number(settings.questionsPerRound);
    const order: AenderungKind[] = ["faktor", "neu", "alt", "kette"];
    // In the order the hyperbook teaches them, cycling when there are more.
    return distinct(
      count,
      (id) => aenderungQuestion(order[Math.floor((id * order.length) / count)], id),
      sentenceKey,
    );
  },
  evaluate: (question, answer, { questionMs }) => evaluateNumber(question, answer, questionMs),
};

// ---------------------------------------------------------------------------
// zinsen — Jahreszinsen, Kapital, Zinssatz, Monate, Zinseszins
// ---------------------------------------------------------------------------

type ZinsKind = "jahreszins" | "kapital" | "zinssatz" | "monate" | "zinseszins";

function zinsQuestion(kind: ZinsKind, id: number): RechenQuestion {
  const base = { id, icon: "piggy", unit: "€", tolerance: MONEY };
  if (kind === "monate") {
    const K = pick([1200, 2400, 3600, 4800, 6000]);
    const p = pick([1, 2, 2.5, 3, 4, 5]);
    // Never one month: the sentence says "Monate".
    const m = pick([2, 3, 4, 6, 8, 9]);
    const Z = clean(((K * p) / 100) * (m / 12));
    return {
      ...base,
      textKey: "games.prozent.texts.zinsen.monate",
      params: { k: euro(K), p: formatNumber(p), m: String(m) },
      answer: euro(Z),
      solution: `Z = ${texEuro(K)} \\cdot ${tex(p / 100)} \\cdot \\frac{${m}}{12} = ${texEuro(Z)}`,
    };
  }
  if (kind === "zinseszins") {
    const K = pick([1000, 2000, 5000]);
    const p = pick([1, 2, 3, 4, 5]);
    const n = pick([2, 3, 4]);
    const end = Math.round(K * (1 + p / 100) ** n * 100) / 100;
    return {
      ...base,
      textKey: "games.prozent.texts.zinsen.zinseszins",
      params: { k: euro(K), p: formatNumber(p), n: String(n) },
      answer: formatNumber(end, 2),
      // A cent either way: rounding every year or only at the end both happen.
      tolerance: 0.015,
      solution: `K_{${n}} = ${texEuro(K)} \\cdot ${tex(1 + p / 100)}^{${n}} \\approx ${tex(end, 2)}\\,\\text{€}`,
    };
  }
  const { K, p, Z } = draw(() => {
    const K = pick([500, 800, 1000, 1200, 1500, 2000, 2500, 3000, 4000, 5000]);
    const p = pick([0.5, 1, 1.5, 2, 2.5, 3, 4]);
    const Z = clean((K * p) / 100);
    return hasAtMost(Z, 2) ? { K, p, Z } : null;
  });
  if (kind === "jahreszins") {
    return {
      ...base,
      textKey: "games.prozent.texts.zinsen.jahreszins",
      params: { k: euro(K), p: formatNumber(p) },
      answer: euro(Z),
      solution: `Z = K \\cdot p\\,\\% = ${texEuro(K)} \\cdot ${tex(p / 100)} = ${texEuro(Z)}`,
    };
  }
  if (kind === "kapital") {
    return {
      ...base,
      textKey: "games.prozent.texts.zinsen.kapital",
      params: { z: euro(Z), p: formatNumber(p) },
      answer: euro(K),
      solution: `K = \\frac{Z}{p\\,\\%} = \\frac{${texEuro(Z)}}{${tex(p / 100)}} = ${texEuro(K)}`,
    };
  }
  return {
    ...base,
    textKey: "games.prozent.texts.zinsen.zinssatz",
    params: { k: euro(K), z: euro(Z) },
    unit: "%",
    answer: formatNumber(p),
    tolerance: EXACT,
    solution: `p\\,\\% = \\frac{Z}{K} = \\frac{${texEuro(Z)}}{${texEuro(K)}} = ${tex(p / 100)} = ${tex(p)}\\,\\%`,
  };
}

const zinsenStage: StageHandler<RechenQuestion> = {
  id: "zinsen",
  forPlayer: hideRechen,
  createQuestions({ settings }) {
    const count = Number(settings.questionsPerRound);
    const order: ZinsKind[] = ["jahreszins", "kapital", "zinssatz", "monate", "zinseszins"];
    return distinct(
      count,
      (id) => zinsQuestion(order[Math.floor((id * order.length) / count)], id),
      sentenceKey,
    );
  },
  evaluate: (question, answer, { questionMs }) => evaluateNumber(question, answer, questionMs),
};

/** The station handlers, in spec order — exported so their generators can be sampled. */
export const prozentStages = [
  schaetzenStage,
  umwandelnStage,
  grundaufgabeStage("prozentsatz", "p"),
  grundaufgabeStage("prozentwert", "W"),
  grundaufgabeStage("grundwert", "G"),
  gemischtStage,
  aenderungStage,
  zinsenStage,
];

export default createStageGame(prozentSpec, prozentStages);
