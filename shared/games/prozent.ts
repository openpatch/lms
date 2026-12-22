import type { GameSpec, SettingsField, StageQuestion } from "../framework";

// ---------------------------------------------------------------------------
// Prozente — UV-MAT-SEK1-07-03, EdM 7, Kapitel 2
//
// The stations follow the sections of the hyperbook chapter "Prozentrechnen"
// (mathematik.openpatch.org/@/mittelstufe-prozentrechnen), so a station can be
// played in the lesson whose Hyperbook section it belongs to: estimating at
// the Prozentstreifen and converting (Prozente verstehen), the three
// Grundaufgaben one by one and then mixed, prozentuale Änderungen with the
// Wachstumsfaktor, and Zinsrechnung including Zinseszins.
// ---------------------------------------------------------------------------

const questionsPerRound = (options: number[], value: number): SettingsField => ({
  type: "select",
  key: "questionsPerRound",
  labelKey: "settings.questionsPerRound",
  options,
  default: value,
});

const duration = (value: number, min = 60, max = 240): SettingsField => ({
  type: "range",
  key: "duration",
  labelKey: "settings.duration",
  min,
  max,
  step: 15,
  default: value,
  unit: "s",
});

const stage = (id: string, settings: SettingsField[]) => ({
  id,
  nameKey: `games.prozent.stages.${id}.name`,
  summaryKey: `games.prozent.stages.${id}.summary`,
  rulesKey: `games.prozent.stages.${id}.rules`,
  settings,
});

/**
 * The pictures a share is estimated from — the ones of the Schätzspiel the
 * Reihe starts with (Glas, Akku, Kreis, Fleck im Hunderterquadrat, Punkte),
 * plus the Prozentstreifen itself and a rectangle filled into a square.
 */
export const SCHAETZ_FORMEN = [
  "streifen",
  "glas",
  "akku",
  "torte",
  "quadrat",
  "verstreut",
  "rechteck",
  "punkte",
] as const;
export type SchaetzForm = (typeof SCHAETZ_FORMEN)[number];

export const prozentSpec: GameSpec = {
  id: "prozent",
  titleKey: "games.prozent.title",
  descriptionKey: "games.prozent.description",
  category: "math",
  grades: ["7"],
  icon: "percent",
  color: "red",
  status: "live",
  minPlayers: 1,
  maxPlayers: 50,
  stages: [
    stage("schaetzen", [
      questionsPerRound([6, 8, 10], 8),
      duration(90),
      {
        type: "multi",
        key: "formen",
        labelKey: "games.prozent.settings.formen",
        options: SCHAETZ_FORMEN.map((value) => ({
          value,
          labelKey: `games.prozent.formen.${value}`,
        })),
        default: [...SCHAETZ_FORMEN],
      },
    ]),
    stage("umwandeln", [questionsPerRound([8, 10, 12], 10), duration(90)]),
    stage("prozentsatz", [questionsPerRound([4, 6, 8], 6), duration(150, 90)]),
    stage("prozentwert", [questionsPerRound([4, 6, 8], 6), duration(150, 90)]),
    stage("grundwert", [questionsPerRound([4, 6, 8], 6), duration(150, 90)]),
    stage("gemischt", [questionsPerRound([6, 8, 10], 8), duration(90)]),
    stage("aenderung", [questionsPerRound([4, 6, 8], 6), duration(180, 90)]),
    stage("zinsen", [questionsPerRound([4, 6, 8], 6), duration(180, 90)]),
  ],
};

// ---------------------------------------------------------------------------
// schaetzen — how much of the picture is coloured?
// ---------------------------------------------------------------------------

export interface SchaetzenQuestion extends StageQuestion {
  form: SchaetzForm;
  /** The coloured share in percent, possibly with decimals. Drawn, never printed, until answered. */
  percent: number;
  /** Fixes the scattered pictures, so the review draws the same one. */
  seed: number;
  /** "punkte": how many dots, and how many of them are coloured. */
  total?: number;
  marked?: number;
  /** "rechteck": width and height of the rectangle as a share of the square's side, in percent. */
  width?: number;
  height?: number;
}

/**
 * A small seeded random generator (mulberry32), the one the Schätzspiel uses:
 * server and client draw the same scattered picture from the same seed.
 */
export function seededRandom(seed: number): () => number {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A share the way the reveal prints it: whole, or to one decimal. */
export function formatPercent(value: number): string {
  return formatNumber(Math.round(value * 10) / 10) + " %";
}

/** An estimate within this many percentage points counts as right. */
export const SCHAETZEN_RIGHT_WITHIN = 5;
/** From this many percentage points off, an estimate scores nothing. */
export const SCHAETZEN_ZERO_AT = 25;

// ---------------------------------------------------------------------------
// umwandeln — Bruch, Dezimalzahl and Prozent of one value
// ---------------------------------------------------------------------------

export type Darstellung = "bruch" | "dezimal" | "prozent";

export interface UmwandelnQuestion extends StageQuestion {
  /** The value as it is shown, as TeX. */
  given: string;
  givenKind: Darstellung;
  /** Which form the player is to find it in. */
  targetKind: Darstellung;
  /** Four candidates in the target form, as TeX. */
  options: string[];
  /** Index of the right option; -1 on a player's device until answered. */
  answerIndex: number;
}

// ---------------------------------------------------------------------------
// The computing stations: prozentsatz, prozentwert, grundwert, aenderung,
// zinsen. A sentence with numbers in it, and one number to type.
// ---------------------------------------------------------------------------

/** What a computing question asks for — also the answer of a "gemischt" question. */
export type Gesucht = "G" | "W" | "p";

export interface RechenQuestion extends StageQuestion {
  icon: string;
  /** i18n key of the sentence, interpolated with `params`. */
  textKey: string;
  /** The numbers of the sentence, already written the German way ("1 200", "3,5"). */
  params: Record<string, string>;
  /** The unit of the answer, shown behind the input ("%", "€", "kg", "" for a factor). */
  unit: string;
  /** The answer, written the German way; empty on a player's device until answered. */
  answer: string;
  /** How far off a typed number may be and still count — half a cent for money. */
  tolerance: number;
  /** A short worked solution as TeX, for the review; empty until answered. */
  solution: string;
}

export interface GemischtQuestion extends StageQuestion {
  icon: string;
  textKey: string;
  params: Record<string, string>;
  /** Which of the three quantities the sentence asks for; "" until answered. */
  answer: Gesucht | "";
}

/** The three answers of a "gemischt" question, in the order they are offered. */
export const GESUCHT_OPTIONS: Gesucht[] = ["G", "W", "p"];

// ---------------------------------------------------------------------------
// Numbers, written and read the German way
// ---------------------------------------------------------------------------

/** Rounds away floating-point noise: 0.1 + 0.2 is 0.3 here. */
export function clean(value: number, digits = 6): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

/**
 * A number as the class writes it: decimal comma, a thin group separator from
 * 10 000 on (EdM writes 1 200 too, but four digits stay readable without one
 * and a number typed back without the space must still look like the answer).
 */
export function formatNumber(value: number, decimals?: number): string {
  const v = decimals == null ? clean(value) : value;
  const text = decimals == null ? String(v) : v.toFixed(decimals);
  const [whole, fraction] = text.split(".");
  const sign = whole.startsWith("-") ? "−" : "";
  const digits = whole.replace("-", "");
  const grouped = digits.length > 4 ? digits.replace(/\B(?=(\d{3})+(?!\d))/g, " ") : digits;
  return sign + grouped + (fraction ? "," + fraction : "");
}

/**
 * Reads a typed number: "1 250", "1.250", "1250,00", "1.250,5", "12,5 %", "0,85".
 * With a comma in it, dots are thousands dots. Without one, a dot followed by
 * exactly three digits is a thousands dot too ("1.250" is 1250 — no answer in
 * this game has three decimal places) unless it starts with 0 ("0.850"); any other dot is a decimal point, since
 * a class typing on an English keyboard writes 2.5 for 2,5.
 */
export function parseNumber(input: string): number | null {
  let text = input
    .trim()
    .replace(/[\s  ]/g, "")
    .replace(/[%€]|kg|g|ml|mAh|l$/gi, "");
  text = text.replace(/−/g, "-");
  if (text === "" || text === "-") return null;
  if (text.includes(",")) {
    text = text.replace(/\./g, "").replace(",", ".");
  } else if ((text.match(/\./g) ?? []).length > 1 || /^-?[1-9]\d{0,2}\.\d{3}$/.test(text)) {
    text = text.replace(/\./g, "");
  }
  if (!/^-?\d*\.?\d+$/.test(text) && !/^-?\d+\.?$/.test(text)) return null;
  const value = Number(text);
  return isFinite(value) ? value : null;
}
