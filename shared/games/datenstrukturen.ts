import type { GameSpec, SettingsField, StageQuestion, StageSettings } from "../framework";

// ---------------------------------------------------------------------------
// Settings shared by the stages
// ---------------------------------------------------------------------------

const questionsPerRound = (options: number[], value: number): SettingsField => ({
  type: "select",
  key: "questionsPerRound",
  labelKey: "settings.questionsPerRound",
  options,
  default: value,
});

const duration = (value: number, max = 180): SettingsField => ({
  type: "range",
  key: "duration",
  labelKey: "settings.duration",
  min: 30,
  max,
  step: 15,
  default: value,
  unit: "s",
});

const toggle = (key: string, value: boolean): SettingsField => ({
  type: "toggle",
  key,
  labelKey: `games.datenstrukturen.settings.${key}`,
  default: value,
});

const structures: SettingsField = {
  type: "multi",
  key: "structures",
  labelKey: "games.datenstrukturen.settings.structures",
  options: [
    { value: "stapel", labelKey: "games.datenstrukturen.settings.structureStapel" },
    { value: "schlange", labelKey: "games.datenstrukturen.settings.structureSchlange" },
    { value: "liste", labelKey: "games.datenstrukturen.settings.structureListe" },
  ],
  default: ["stapel", "schlange", "liste"],
};

/** Which structures the Ablauf station may deal out. */
export function readStructures(settings: StageSettings): StructureKind[] {
  const picked = settings.structures;
  const kinds: StructureKind[] = [];
  if (Array.isArray(picked) && picked.includes("stapel")) kinds.push("stapel");
  if (Array.isArray(picked) && picked.includes("schlange")) kinds.push("schlange");
  if (Array.isArray(picked) && picked.includes("liste")) kinds.push("liste");
  return kinds.length > 0 ? kinds : ["stapel", "schlange", "liste"];
}

/** Whether the Ablauf station may include Grenzfälle (leere Struktur, kein Zugriff). */
export function readEdgeCases(settings: StageSettings): boolean {
  const value = settings.edgeCases;
  return typeof value === "boolean" ? value : false;
}

/** Whether the Wahl station may ask about kombinierte Fälle (zwei Stapel, …). */
export function readCombined(settings: StageSettings): boolean {
  const value = settings.combined;
  return typeof value === "boolean" ? value : false;
}

// ---------------------------------------------------------------------------
// The three structures and the operations on them
// ---------------------------------------------------------------------------

/** The three lineare Datenstrukturen of the chapter. */
export type StructureKind = "stapel" | "schlange" | "liste";

/** An answer option of the Wahl station — the three structures, or two of one. */
export type ChoiceId = "schlange" | "stapel" | "liste" | "zweiSchlangen" | "zweiStapel";

export const CHOICE_IDS: ChoiceId[] = ["schlange", "stapel", "liste", "zweiSchlangen", "zweiStapel"];

/** i18n key of a Wahl option's label. */
export function choiceKey(id: ChoiceId): string {
  return `games.datenstrukturen.choice.${id}`;
}

const CLASS_NAME: Record<StructureKind, string> = {
  stapel: "Stack",
  schlange: "Queue",
  liste: "List",
};

const VARIABLE: Record<StructureKind, string> = {
  stapel: "stapel",
  schlange: "schlange",
  liste: "liste",
};

/**
 * One operation on a structure, the way the chapter's listings write it:
 * `push("Anna")`, `pop()`, `top()` — queries may carry `print`, which wraps
 * the call in `IO.println(...)` and makes the step produce an output line.
 * `arg: null` renders as `push(null)` — the Abitur classes refuse null.
 */
export interface Op {
  m: string;
  arg?: string | null;
  print?: boolean;
}

/** The Java line of one operation. */
export function opCode(kind: StructureKind, op: Op): string {
  const args = op.arg === undefined ? "" : op.arg === null ? "null" : `"${op.arg}"`;
  const call = `${VARIABLE[kind]}.${op.m}(${args})`;
  return op.print ? `IO.println(${call});` : `${call};`;
}

/** The declaration line of the structure variable. */
export function declarationLine(kind: StructureKind): string {
  const c = CLASS_NAME[kind];
  return `${c}<String> ${VARIABLE[kind]} = new ${c}<String>();`;
}

/**
 * One step of a run: the code line, its output if it has one, and a snapshot
 * of the structure afterwards. `elements` is in visual order — for a Stapel
 * the top first, for a Schlange the front first, for a Liste first to last;
 * `current` is the Liste's aktuelles Element as an index, -1 when there is none.
 *
 * `edge` marks a Grenzfall: an operation that did nothing because the
 * structure was empty or had no access, or a query that answered `null`
 * because of it. The Ablauf generator uses it to keep edge cases behind a
 * setting.
 */
export interface TraceStep {
  code: string;
  out?: string;
  elements: string[];
  current: number;
  edge?: boolean;
}

/**
 * Runs a sequence of operations on an initially empty structure and returns
 * every step with its snapshot — the semantics of the Abitur classes Stack,
 * Queue and List as the chapter's Dokumentation spells them out:
 *
 * - Stack/Queue: `top`/`front` on the empty structure give `null`,
 *   `pop`/`dequeue` on it do nothing, `push`/`enqueue` of `null` do nothing.
 * - List: `insert` goes *before* the current element and keeps it current;
 *   into an empty list it inserts but leaves `hasAccess` false; into a
 *   non-empty list without access it does nothing. `remove` deletes the
 *   current element and moves current to its successor (or to no access).
 *   `next` past the last element ends the access. `append` never touches
 *   current.
 */
export function runTrace(kind: StructureKind, ops: Op[]): TraceStep[] {
  // Index 0 is the accessible end: top of the stack, front of the queue,
  // first node of the list.
  let elements: string[] = [];
  let current = -1;
  const steps: TraceStep[] = [];

  const hasAccess = () => current >= 0 && current < elements.length;

  for (const op of ops) {
    let out: string | undefined;
    let edge = false;

    if (kind === "stapel") {
      if (op.m === "push") {
        if (op.arg != null) elements.unshift(op.arg);
        else edge = true;
      } else if (op.m === "pop") {
        if (elements.length > 0) elements.shift();
        else edge = true;
      } else if (op.m === "top") {
        out = elements.length > 0 ? elements[0] : "null";
        edge = elements.length === 0;
      } else if (op.m === "isEmpty") {
        out = String(elements.length === 0);
      }
    } else if (kind === "schlange") {
      if (op.m === "enqueue") {
        if (op.arg != null) elements.push(op.arg);
        else edge = true;
      } else if (op.m === "dequeue") {
        if (elements.length > 0) elements.shift();
        else edge = true;
      } else if (op.m === "front") {
        out = elements.length > 0 ? elements[0] : "null";
        edge = elements.length === 0;
      } else if (op.m === "isEmpty") {
        out = String(elements.length === 0);
      }
    } else {
      switch (op.m) {
        case "append":
          if (op.arg != null) elements.push(op.arg);
          else edge = true;
          break;
        case "insert":
          if (op.arg == null) {
            edge = true;
          } else if (elements.length === 0) {
            // Into the empty list it inserts, but current stays null.
            elements.push(op.arg);
            current = -1;
          } else if (hasAccess()) {
            // Before the current element, which stays current.
            elements.splice(current, 0, op.arg);
            current += 1;
          } else {
            edge = true;
          }
          break;
        case "remove":
          if (hasAccess()) {
            elements.splice(current, 1);
            if (current >= elements.length) current = -1;
          } else {
            edge = true;
          }
          break;
        case "toFirst":
          if (elements.length > 0) current = 0;
          else edge = true;
          break;
        case "toLast":
          if (elements.length > 0) current = elements.length - 1;
          else edge = true;
          break;
        case "next":
          if (hasAccess()) {
            current += 1;
            if (current >= elements.length) current = -1;
          } else {
            edge = true;
          }
          break;
        case "getContent":
          out = hasAccess() ? elements[current] : "null";
          edge = !hasAccess();
          break;
        case "setContent":
          if (hasAccess() && op.arg != null) elements[current] = op.arg;
          else edge = true;
          break;
        case "hasAccess":
          out = String(hasAccess());
          break;
        case "isEmpty":
          out = String(elements.length === 0);
          break;
      }
    }

    steps.push({
      code: opCode(kind, op),
      out,
      elements: [...elements],
      current,
      edge: edge || undefined,
    });
  }

  return steps;
}

// ---------------------------------------------------------------------------
// Questions
// ---------------------------------------------------------------------------

/** Wahl: which structure fits a situation — the chapter's "Wer kommt als Nächstes dran?" */
export interface WahlQuestion extends StageQuestion {
  /** i18n key of the situation. */
  situationKey: string;
  /** The option ids on the buttons. */
  options: ChoiceId[];
  answerIndex: number;
  /** i18n key of the one-line justification shown in the review. */
  reasonKey: string;
}

/** Ablauf: run the operations in your head, write down the outputs. */
export interface AblaufQuestion extends StageQuestion {
  kind: StructureKind;
  /** The full listing, `void main() { … }` included. */
  code: string[];
  /** The printed lines, in order. Blanked for the player until they answered. */
  expected: string[];
  /** The run, step by step — for the reveal and the review. */
  steps: TraceStep[];
}

/** Grenzfaelle: what does one call do in one edge situation. */
export interface GrenzfallQuestion extends StageQuestion {
  kind: StructureKind;
  /** Declaration and setup operations, as listing lines. */
  setupCode: string[];
  /** The one call that is asked about. */
  callCode: string;
  /** i18n key of the question, e.g. "Was liefert …?" */
  promptKey: string;
  /** i18n keys of the options. */
  optionKeys: string[];
  answerIndex: number;
  reasonKey: string;
}

// ---------------------------------------------------------------------------
// The Wahl situations — the chapter's own "Wer kommt als Nächstes dran?"
// items and the Rückblick's Aufgabe 2. `combined` situations need two
// structures and are only asked when the host turns the toggle on.
// ---------------------------------------------------------------------------

export interface Situation {
  id: string;
  answer: ChoiceId;
  combined?: boolean;
}

export const SITUATIONS: Situation[] = [
  { id: "serverAnfragen", answer: "schlange" },
  { id: "drucker", answer: "schlange" },
  { id: "netzwerkpakete", answer: "schlange" },
  { id: "arztpraxis", answer: "schlange" },
  { id: "callcenter", answer: "schlange" },
  { id: "drucker3d", answer: "schlange" },
  { id: "rueckgaengig", answer: "stapel" },
  { id: "zurueckKnopf", answer: "stapel" },
  { id: "klammerpruefung", answer: "stapel" },
  { id: "methodenaufrufe", answer: "stapel" },
  { id: "bewerbungen", answer: "stapel" },
  { id: "labyrinth", answer: "stapel" },
  { id: "nachrichtenverlauf", answer: "liste" },
  { id: "agTeilnehmer", answer: "liste" },
  { id: "playlist", answer: "liste" },
  { id: "bestenliste", answer: "liste" },
  { id: "browserVorwaerts", answer: "zweiStapel", combined: true },
  { id: "notaufnahme", answer: "zweiSchlangen", combined: true },
];

export function situationKey(id: string): string {
  return `games.datenstrukturen.situations.${id}`;
}

// ---------------------------------------------------------------------------
// The Grenzfaelle cases — the edge behaviour of the Abitur classes as the
// Dokumentationen of the chapter spell it out.
// ---------------------------------------------------------------------------

export interface GrenzfallCase {
  id: string;
  kind: StructureKind;
  /** Operations run before the asked call. */
  setup: Op[];
  /** The call that is asked about. */
  call: Op;
  /** i18n key of the question. */
  promptKey: string;
  /** i18n keys of the options. */
  optionKeys: string[];
  answerIndex: number;
}

const OPT = {
  null_: "games.datenstrukturen.grenzfall.opt.null",
  nichtsLeer: "games.datenstrukturen.grenzfall.opt.nichtsLeer",
  nichtsKeinZugriff: "games.datenstrukturen.grenzfall.opt.nichtsKeinZugriff",
  exception: "games.datenstrukturen.grenzfall.opt.exception",
  true_: "games.datenstrukturen.grenzfall.opt.true",
  false_: "games.datenstrukturen.grenzfall.opt.false",
};

export const GRENZFAELLE: GrenzfallCase[] = [
  {
    id: "stapelTopLeer",
    kind: "stapel",
    setup: [],
    call: { m: "top", print: true },
    promptKey: "games.datenstrukturen.grenzfall.prompt.topLeer",
    optionKeys: [OPT.null_, OPT.exception, "games.datenstrukturen.grenzfall.opt.letztesEntfernt"],
    answerIndex: 0,
  },
  {
    id: "stapelPopLeer",
    kind: "stapel",
    setup: [],
    call: { m: "pop" },
    promptKey: "games.datenstrukturen.grenzfall.prompt.popLeer",
    optionKeys: [OPT.nichtsLeer, OPT.exception, "games.datenstrukturen.grenzfall.opt.oberstesGeliefert"],
    answerIndex: 0,
  },
  {
    id: "stapelPushNull",
    kind: "stapel",
    setup: [{ m: "push", arg: "Anna" }],
    call: { m: "push", arg: null },
    promptKey: "games.datenstrukturen.grenzfall.prompt.pushNull",
    optionKeys: ["games.datenstrukturen.grenzfall.opt.nullOben", OPT.nichtsLeer, OPT.exception],
    answerIndex: 1,
  },
  {
    id: "stapelTopNachPop",
    kind: "stapel",
    setup: [
      { m: "push", arg: "A" },
      { m: "push", arg: "B" },
      { m: "pop" },
    ],
    call: { m: "top", print: true },
    promptKey: "games.datenstrukturen.grenzfall.prompt.topNachPop",
    optionKeys: ["A", "B", OPT.null_],
    answerIndex: 0,
  },
  {
    id: "schlangeFrontLeer",
    kind: "schlange",
    setup: [],
    call: { m: "front", print: true },
    promptKey: "games.datenstrukturen.grenzfall.prompt.frontLeer",
    optionKeys: [OPT.null_, OPT.exception, "games.datenstrukturen.grenzfall.opt.letztesEntfernt"],
    answerIndex: 0,
  },
  {
    id: "schlangeDequeueLeer",
    kind: "schlange",
    setup: [],
    call: { m: "dequeue" },
    promptKey: "games.datenstrukturen.grenzfall.prompt.dequeueLeer",
    optionKeys: [OPT.nichtsLeer, OPT.exception, "games.datenstrukturen.grenzfall.opt.vorderstesGeliefert"],
    answerIndex: 0,
  },
  {
    id: "schlangeDequeueReihenfolge",
    kind: "schlange",
    setup: [
      { m: "enqueue", arg: "A" },
      { m: "enqueue", arg: "B" },
    ],
    call: { m: "dequeue" },
    promptKey: "games.datenstrukturen.grenzfall.prompt.dequeueReihenfolge",
    optionKeys: [
      "games.datenstrukturen.grenzfall.opt.aEntfernt",
      "games.datenstrukturen.grenzfall.opt.bEntfernt",
      OPT.nichtsLeer,
    ],
    answerIndex: 0,
  },
  {
    id: "listeGetContentOhneZugriff",
    kind: "liste",
    setup: [
      { m: "append", arg: "Anna" },
      { m: "append", arg: "Ben" },
    ],
    call: { m: "getContent", print: true },
    promptKey: "games.datenstrukturen.grenzfall.prompt.getContentOhneZugriff",
    optionKeys: [OPT.null_, "Anna", "Ben"],
    answerIndex: 0,
  },
  {
    id: "listeInsertOhneZugriff",
    kind: "liste",
    setup: [
      { m: "append", arg: "Anna" },
      { m: "append", arg: "Ben" },
    ],
    call: { m: "insert", arg: "Cem" },
    promptKey: "games.datenstrukturen.grenzfall.prompt.insertOhneZugriff",
    optionKeys: [
      OPT.nichtsKeinZugriff,
      "games.datenstrukturen.grenzfall.opt.cemVorAnna",
      "games.datenstrukturen.grenzfall.opt.cemAnsEnde",
    ],
    answerIndex: 0,
  },
  {
    id: "listeInsertLeer",
    kind: "liste",
    setup: [],
    call: { m: "insert", arg: "Anna" },
    promptKey: "games.datenstrukturen.grenzfall.prompt.insertLeer",
    optionKeys: [
      "games.datenstrukturen.grenzfall.opt.drinKeinZugriff",
      "games.datenstrukturen.grenzfall.opt.drinUndAktuell",
      OPT.nichtsLeer,
    ],
    answerIndex: 0,
  },
  {
    id: "listeRemoveNachfolger",
    kind: "liste",
    setup: [
      { m: "append", arg: "A" },
      { m: "append", arg: "B" },
      { m: "append", arg: "C" },
      { m: "toFirst" },
      { m: "next" },
    ],
    call: { m: "remove" },
    promptKey: "games.datenstrukturen.grenzfall.prompt.removeNachfolger",
    optionKeys: [
      "games.datenstrukturen.grenzfall.opt.bWegCaktuell",
      "games.datenstrukturen.grenzfall.opt.bWegKeinZugriff",
      "games.datenstrukturen.grenzfall.opt.aWeg",
    ],
    answerIndex: 0,
  },
  {
    id: "listeNextAmEnde",
    kind: "liste",
    setup: [
      { m: "append", arg: "A" },
      { m: "toFirst" },
      { m: "next" },
    ],
    call: { m: "hasAccess", print: true },
    promptKey: "games.datenstrukturen.grenzfall.prompt.nextAmEnde",
    optionKeys: [OPT.false_, OPT.true_, OPT.null_],
    answerIndex: 0,
  },
];

export function grenzfallReasonKey(id: string): string {
  return `games.datenstrukturen.why.grenzfall.${id}`;
}

// ---------------------------------------------------------------------------
// The live stage: Spielwiese — a short operations sequence on a Stapel or a
// Schlange, and the question "what does top()/front() give now?" The round
// keeps the events; each player settles them in order against the clock.
// ---------------------------------------------------------------------------

export interface SpielwieseEvent {
  id: number;
  kind: "stapel" | "schlange";
  /** Declaration plus the operations, as listing lines. */
  code: string[];
  /** The asked query: `top` on a Stapel, `front` on a Schlange. */
  ask: "top" | "front";
  /** The clickable answers — values, not keys. */
  options: string[];
  answerIndex: number;
  /** The structure after the last operation, top/front first. Stripped from
   *  what a player sees while the round runs — it would be the answer. */
  elements: string[];
}

export interface SpielwieseSettled {
  id: number;
  pick: number;
  truth: string;
  correct: boolean;
  elements: string[];
}

export interface SpielwieseExtra {
  events: SpielwieseEvent[];
  offered: number;
  /** Per player, the events they settled, with the truth for the flash. */
  settled?: Record<string, SpielwieseSettled[]>;
}

// ---------------------------------------------------------------------------
// The spec — Lineare Datenstrukturen, Qualifikationsphase.
//
// The stations follow the hyperbook's chapter *Lineare Datenstrukturen*
// (oberstufe/oop/02-erweiterungen/04-lineare-datenstrukturen): the three
// structures' Zugriffsregeln and their Abitur classes Stack, Queue and List.
//
// | Stage | Kapitel section |
// | --- | --- |
// | wahl | "Wer kommt als Nächstes dran?" (Einstieg + Rückblick Aufgabe 2) |
// | ablauf | "Erst einmal ausprobieren" + Rückblick Aufgabe 1 |
// | grenzfaelle | Dokumentation + Grenzfälle of all three structures |
// | spielwiese | the interactive Stapel/Schlange widget of the Einstieg pages |
// ---------------------------------------------------------------------------

export const datenstrukturenSpec: GameSpec = {
  id: "datenstrukturen",
  titleKey: "games.datenstrukturen.title",
  descriptionKey: "games.datenstrukturen.description",
  category: "cs",
  grades: ["Q1", "Q2"],
  icon: "stack",
  color: "purple",
  status: "live",
  minPlayers: 1,
  maxPlayers: 50,
  stages: [
    {
      id: "wahl",
      nameKey: "games.datenstrukturen.stages.wahl.name",
      summaryKey: "games.datenstrukturen.stages.wahl.summary",
      rulesKey: "games.datenstrukturen.stages.wahl.rules",
      settings: [questionsPerRound([6, 8, 10], 8), duration(90), toggle("combined", false)],
    },
    {
      id: "ablauf",
      nameKey: "games.datenstrukturen.stages.ablauf.name",
      summaryKey: "games.datenstrukturen.stages.ablauf.summary",
      rulesKey: "games.datenstrukturen.stages.ablauf.rules",
      settings: [
        questionsPerRound([4, 6, 8], 6),
        duration(150, 240),
        structures,
        toggle("edgeCases", false),
      ],
    },
    {
      id: "grenzfaelle",
      nameKey: "games.datenstrukturen.stages.grenzfaelle.name",
      summaryKey: "games.datenstrukturen.stages.grenzfaelle.summary",
      rulesKey: "games.datenstrukturen.stages.grenzfaelle.rules",
      settings: [questionsPerRound([6, 8, 10], 8), duration(90)],
    },
    {
      id: "spielwiese",
      nameKey: "games.datenstrukturen.stages.spielwiese.name",
      summaryKey: "games.datenstrukturen.stages.spielwiese.summary",
      rulesKey: "games.datenstrukturen.stages.spielwiese.rules",
      settings: [
        {
          type: "select",
          key: "eventsPerRound",
          labelKey: "games.datenstrukturen.settings.eventsPerRound",
          options: [6, 8, 10, 12],
          default: 8,
        },
        duration(90),
      ],
    },
  ],
};
