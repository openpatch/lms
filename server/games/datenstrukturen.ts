import {
  CHOICE_IDS,
  GRENZFAELLE,
  SITUATIONS,
  declarationLine,
  datenstrukturenSpec,
  grenzfallReasonKey,
  opCode,
  readCombined,
  readEdgeCases,
  readStructures,
  runTrace,
  situationKey,
  type AblaufQuestion,
  type GrenzfallQuestion,
  type Op,
  type SpielwieseEvent,
  type SpielwieseExtra,
  type StructureKind,
  type WahlQuestion,
} from "../../shared/games/datenstrukturen";
import { liveScore, liveTally, speedPoints } from "../../shared/framework";
import { answerMatches, sequenceMatches, sequenceScore } from "../../shared/code-answer";
import { recordLiveEvent, createStageGame, type StageHandler } from "../framework";

/*
 * Lineare Datenstrukturen (Qualifikationsphase) — one handler per stage,
 * fed by the hyperbook chapter's own material: the "Wer kommt als Nächstes
 * dran?" situations, the "Erst einmal ausprobieren" operation sequences, the
 * Grenzfälle of the Abitur classes' Dokumentationen, and the live Stapel /
 * Schlange Spielwiese of the Einstieg pages.
 *
 * The operation sequences are simulated by the shared runTrace, so what the
 * server grades a typed answer against is exactly what the client draws in
 * the reveal and the review.
 */

function randomInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function shuffle<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** Up to `count` values, without repetition, in the order they were picked. */
function sample<T>(values: readonly T[], count: number): T[] {
  const copy = [...values];
  const picked: T[] = [];
  while (picked.length < count && copy.length > 0) {
    picked.push(copy.splice(randomInt(0, copy.length - 1), 1)[0]);
  }
  return picked;
}

function build<Q extends object>(count: number, make: (index: number) => Q): (Q & { id: number })[] {
  return Array.from({ length: count }, (_, id) => ({ ...make(id), id }));
}

const NAMES = [
  "Anna",
  "Ben",
  "Cem",
  "Dora",
  "Emil",
  "Finn",
  "Greta",
  "Hannes",
  "Ida",
  "Jonas",
  "Klara",
  "Lina",
  "Mia",
  "Noah",
] as const;

// ---------------------------------------------------------------------------
// wahl — which structure fits the situation
// ---------------------------------------------------------------------------

const wahlStage: StageHandler<WahlQuestion> = {
  id: "wahl",

  forPlayer: (question) => ({ ...question, answerIndex: -1 }),

  createQuestions({ settings }) {
    const combined = readCombined(settings);
    const pool = SITUATIONS.filter((s) => combined || !s.combined);
    const baseOptions = combined ? CHOICE_IDS : CHOICE_IDS.filter((id) => !id.startsWith("zwei"));
    return build(Number(settings.questionsPerRound), () => {
      const situation = pick(pool);
      // The answer plus distractors from the allowed pool — never twice.
      const distractors = shuffle(baseOptions.filter((id) => id !== situation.answer)).slice(
        0,
        randomInt(2, 3),
      );
      const options = shuffle([situation.answer, ...distractors]);
      return {
        situationKey: situationKey(situation.id),
        options,
        answerIndex: options.indexOf(situation.answer),
        reasonKey: `games.datenstrukturen.why.situations.${situation.id}`,
      };
    });
  },

  evaluate(question, answer, { questionMs }) {
    const correct = Number(answer) === question.answerIndex;
    return { correct, points: correct ? speedPoints(questionMs / 1000) : 0 };
  },
};

// ---------------------------------------------------------------------------
// ablauf — run the operations in your head, write down the outputs
// ---------------------------------------------------------------------------

const ADD_OP: Record<StructureKind, string> = { stapel: "push", schlange: "enqueue", liste: "append" };

const MUTATIONS: Record<StructureKind, string[]> = {
  stapel: ["pop"],
  schlange: ["dequeue"],
  liste: ["insert", "remove", "next", "toFirst", "toLast", "setContent"],
};

const QUERIES: Record<StructureKind, string[]> = {
  stapel: ["top", "isEmpty"],
  schlange: ["front", "isEmpty"],
  liste: ["getContent", "hasAccess", "isEmpty"],
};

/** A random operation, queries printed so they produce an output line. */
function randomOp(kind: StructureKind, names: readonly string[]): Op {
  const roll = Math.random();
  if (roll < 0.35) {
    return { m: ADD_OP[kind], arg: pick(names) };
  }
  if (roll < 0.75) {
    const m = pick(MUTATIONS[kind]);
    return m === "insert" || m === "setContent" ? { m, arg: pick(names) } : { m };
  }
  return { m: pick(QUERIES[kind]), print: true };
}

/** The final query of an Ablauf question: the state read out at the end. */
function finalQuery(kind: StructureKind): Op[] {
  if (kind === "liste") return [{ m: "toFirst" }, { m: "getContent", print: true }];
  return [{ m: kind === "stapel" ? "top" : "front", print: true }];
}

function makeAblaufQuestion(id: number, kinds: StructureKind[], edge: boolean): AblaufQuestion {
  for (let attempt = 0; attempt < 60; attempt++) {
    const kind = pick(kinds);
    const names = sample(NAMES, randomInt(3, 5));
    const ops: Op[] = [];
    // A few adds first, so the structure is not empty from the start.
    for (let i = 0, adds = randomInt(2, 3); i < adds; i++) {
      ops.push({ m: ADD_OP[kind], arg: names[i % names.length] });
    }
    const total = randomInt(5, 8);
    while (ops.length < total) ops.push(randomOp(kind, names));
    ops.push(...finalQuery(kind));

    const steps = runTrace(kind, ops);
    if (!edge && steps.some((step) => step.edge)) continue;
    const expected = steps.filter((step) => step.out !== undefined).map((step) => step.out!);
    if (expected.length === 0) continue;

    return {
      id,
      kind,
      code: [
        "void main() {",
        `    ${declarationLine(kind)}`,
        ...ops.map((op) => `    ${opCode(kind, op)}`),
        "}",
      ],
      expected,
      steps,
    };
  }
  // Fallback that always works: three adds, one removal, one query.
  const kind = kinds[0];
  const ops: Op[] = [
    { m: ADD_OP[kind], arg: "Anna" },
    { m: ADD_OP[kind], arg: "Ben" },
    { m: ADD_OP[kind], arg: "Cem" },
    ...finalQuery(kind),
  ];
  const steps = runTrace(kind, ops);
  return {
    id,
    kind,
    code: [
      "void main() {",
      `    ${declarationLine(kind)}`,
      ...ops.map((op) => `    ${opCode(kind, op)}`),
      "}",
    ],
    expected: steps.filter((step) => step.out !== undefined).map((step) => step.out!),
    steps,
  };
}

const ablaufStage: StageHandler<AblaufQuestion> = {
  id: "ablauf",

  // The outputs and the steps' outputs are the answer — blank them. The code
  // lines stay: they are the question.
  forPlayer: (question) => ({
    ...question,
    expected: question.expected.map(() => ""),
    steps: question.steps.map((step) => ({ ...step, out: undefined })),
  }),

  createQuestions({ settings }) {
    const kinds = readStructures(settings);
    const edge = readEdgeCases(settings);
    return build(Number(settings.questionsPerRound), (id) => makeAblaufQuestion(id, kinds, edge));
  },

  evaluate(question, answer, { questionMs }) {
    if (question.expected.length === 1) {
      const correct = answerMatches(question.expected[0], answer);
      return { correct, points: correct ? speedPoints(questionMs / 1000, 2, 40) : 0 };
    }
    if (sequenceMatches(question.expected, answer)) {
      return { correct: true, points: speedPoints(questionMs / 1000, 2, 50) };
    }
    // Some lines right is worth something — tracing is the exercise.
    return { correct: false, points: Math.round(40 * sequenceScore(question.expected, answer)) };
  },
};

// ---------------------------------------------------------------------------
// grenzfaelle — one call in one edge situation
// ---------------------------------------------------------------------------

const grenzfaelleStage: StageHandler<GrenzfallQuestion> = {
  id: "grenzfaelle",

  forPlayer: (question) => ({ ...question, answerIndex: -1 }),

  createQuestions({ settings }) {
    return build(Number(settings.questionsPerRound), () => {
      const casse = pick(GRENZFAELLE);
      return {
        kind: casse.kind,
        setupCode: [declarationLine(casse.kind), ...casse.setup.map((op) => opCode(casse.kind, op))],
        callCode: opCode(casse.kind, casse.call),
        promptKey: casse.promptKey,
        optionKeys: casse.optionKeys,
        answerIndex: casse.answerIndex,
        reasonKey: grenzfallReasonKey(casse.id),
      };
    });
  },

  evaluate(question, answer, { questionMs }) {
    const correct = Number(answer) === question.answerIndex;
    return { correct, points: correct ? speedPoints(questionMs / 1000) : 0 };
  },
};

// ---------------------------------------------------------------------------
// spielwiese — live: a short operations sequence, "what comes out next?"
// ---------------------------------------------------------------------------

/** One event: a Stapel or a Schlange gets a few operations, then one query. */
function makeEvent(id: number): SpielwieseEvent {
  const kind: "stapel" | "schlange" = pick(["stapel", "schlange"]);
  const add = kind === "stapel" ? "push" : "enqueue";
  const remove = kind === "stapel" ? "pop" : "dequeue";

  const names = sample(NAMES, randomInt(2, 4));
  const ops: Op[] = names.map((name) => ({ m: add, arg: name }));
  // A removal in the middle — the FIFO/LIFO difference lives in it.
  if (names.length > 1 && Math.random() < 0.5) ops.push({ m: remove });
  // One more added after that.
  if (Math.random() < 0.4) {
    const extra = pick(NAMES.filter((name) => !names.includes(name)));
    ops.push({ m: add, arg: extra });
  }

  const steps = runTrace(kind, ops);
  const last = steps[steps.length - 1];
  const ask = kind === "stapel" ? "top" : "front";
  const answer = last.elements.length > 0 ? last.elements[0] : "null";

  // The plausible wrong answers: the *other* end of the structure (that is
  // what LIFO vs FIFO is about), and null.
  const options = new Set<string>([answer]);
  if (last.elements.length > 1) options.add(last.elements[last.elements.length - 1]);
  if (answer !== "null") options.add("null");
  while (options.size < 3) options.add(pick(NAMES));
  const shuffled = shuffle([...options]);

  return {
    id,
    kind,
    code: [declarationLine(kind), ...ops.map((op) => opCode(kind, op))],
    ask,
    options: shuffled,
    answerIndex: shuffled.indexOf(answer),
    elements: last.elements,
  };
}

const MAX_EVENT_BATCH = 20;

const spielwieseStage: StageHandler = {
  id: "spielwiese",
  live: true,

  // A live stage has no questions to blank out; the board is the events, and
  // the answer is not in them until the round is over.
  forPlayer: (question) => question,
  createQuestions: () => [],

  createExtra({ settings }) {
    const total = Number(settings.eventsPerRound ?? 8);
    const events = Array.from({ length: total }, (_, id) => makeEvent(id));
    return { events, offered: events.length } satisfies Partial<SpielwieseExtra>;
  },

  evaluate: () => ({ correct: false, points: 0 }),

  // The events are the board; what must not travel is the answer key and the
  // final structure (it would be the answer). Each player gets only their own
  // settled events back — with the truth, for the flash. Once the round is
  // over, the key is revealed for the summary.
  extraForPlayer(extra, playerId, over) {
    const { settled, ...rest } = extra as Partial<SpielwieseExtra> & Record<string, unknown>;
    const events = (rest.events ?? []).map((event) => ({
      ...event,
      answerIndex: over ? event.answerIndex : -1,
      elements: over ? event.elements : [],
    }));
    const own = settled?.[playerId];
    return {
      ...rest,
      events,
      settled: own ? { [playerId]: own } : {},
    };
  },

  onAction(data, payload, playerId) {
    if (payload.action !== "hits") return false;
    const batch = payload as { events?: unknown };
    if (!Array.isArray(batch.events) || batch.events.length > MAX_EVENT_BATCH) return false;

    const extra = data.extra as unknown as SpielwieseExtra;
    const { events } = extra;
    let changed = false;

    for (const reportRaw of batch.events) {
      const tally = liveTally(data, playerId);
      // Events settle in order and exactly once: the next one a player may
      // report is the one after everything they have reported so far.
      const next = tally.hits + tally.misses;
      const report = reportRaw as { id?: unknown; pick?: unknown; ms?: unknown };
      if (Number(report.id) !== next) continue;
      const event = events[next];
      if (!event) continue;

      const pickIndex = Number(report.pick);
      const correct = Number.isInteger(pickIndex) && pickIndex === event.answerIndex;
      const ms = report.ms == null ? null : Number(report.ms);
      const reactionMs = ms != null && isFinite(ms) && ms >= 0 ? ms : null;

      recordLiveEvent(data, playerId, {
        correct,
        points: correct ? speedPoints((reactionMs ?? 10_000) / 1000, 3, 30) : 0,
        ms: correct && reactionMs != null ? reactionMs : undefined,
      });
      const mine = (extra.settled ??= {});
      (mine[playerId] ??= []).push({
        id: event.id,
        pick: pickIndex,
        truth: event.options[event.answerIndex],
        correct,
        elements: event.elements,
      });
      changed = true;
    }
    return changed;
  },

  // The round is over once everybody has settled every event — no waiting
  // for the clock with three events left.
  isFinished(data, players) {
    const { events } = data.extra as unknown as SpielwieseExtra;
    return players.every((player) => {
      const tally = liveTally(data, player.id);
      return tally.hits + tally.misses >= events.length;
    });
  },

  scorePlayer: (data, playerId) => liveScore(data, playerId),
};

export default createStageGame(datenstrukturenSpec, [
  wahlStage,
  ablaufStage,
  grenzfaelleStage,
  spielwieseStage,
] as StageHandler[]);
