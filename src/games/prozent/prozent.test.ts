import { describe, expect, it } from "vitest";
import { prozentStages } from "../../../server/games/prozent";
import {
  parseNumber,
  prozentSpec,
  type RechenQuestion,
  type UmwandelnQuestion,
} from "../../../shared/games/prozent";
import type { StageHandler } from "../../../server/framework";
import type { StageQuestion } from "../../../shared/framework";
import de from "../../locales/de.json";
import en from "../../locales/en.json";

const ROUNDS = 200;

/** Many rounds of a station at its longest setting, where repeats are likeliest. */
function rounds<Q extends StageQuestion>(id: string): { stage: StageHandler<Q>; questions: Q[] }[] {
  const stage = prozentStages.find((s) => s.id === id) as unknown as StageHandler<Q>;
  const field = prozentSpec.stages
    .find((s) => s.id === id)!
    .settings.find((s) => s.key === "questionsPerRound")!;
  const count = Math.max(...(field as { options: number[] }).options);
  const create = stage.createQuestions as (context: unknown) => Q[];
  return Array.from({ length: ROUNDS }, () => {
    const questions = create({ settings: { questionsPerRound: count } });
    expect(questions).toHaveLength(count);
    return { stage, questions };
  });
}

const lookup = (locale: unknown, key: string): unknown =>
  key.split(".").reduce<unknown>((node, part) => (node as Record<string, unknown>)?.[part], locale);

describe("Prozente", () => {
  it("reads numbers the way a class types them", () => {
    const cases: [string, number | null][] = [
      ["1 250", 1250],
      ["1.250", 1250],
      ["1250,00", 1250],
      ["1.250,5", 1250.5],
      ["12,5 %", 12.5],
      ["2.5", 2.5],
      ["0.850", 0.85],
      ["1250 €", 1250],
      ["", null],
      ["abc", null],
    ];
    for (const [text, value] of cases) expect(parseNumber(text), text).toBe(value);
  });

  for (const id of ["prozentsatz", "prozentwert", "grundwert", "aenderung", "zinsen"]) {
    it(`${id}: no repeats, the answer counts, the device never gets it`, () => {
      for (const { stage, questions } of rounds<RechenQuestion>(id)) {
        const seen = new Set(questions.map((q) => q.textKey + JSON.stringify(q.params)));
        expect(seen.size).toBe(questions.length);
        for (const question of questions) {
          const grade = (answer: string) =>
            stage.evaluate!(question, answer, { questionMs: 1000 } as never, {} as never).correct;
          expect(grade(question.answer), question.answer).toBe(true);
          expect(grade(String(parseNumber(question.answer)! + 1))).toBe(false);
          expect(stage.forPlayer!(question)).toMatchObject({
            answer: "",
            solution: "",
          });
          for (const locale of [de, en]) {
            const text = lookup(locale, question.textKey);
            expect(typeof text, question.textKey).toBe("string");
            for (const [, name] of (text as string).matchAll(/\{\{(\w+)\}\}/g)) {
              expect(question.params, question.textKey).toHaveProperty(name);
            }
          }
          expect(question.params.m).not.toBe("1");
        }
      }
    });
  }

  it("umwandeln: four different options and no repeats", () => {
    for (const { questions } of rounds<UmwandelnQuestion>("umwandeln")) {
      expect(new Set(questions.map((q) => q.given + q.targetKind)).size).toBe(questions.length);
      for (const question of questions) expect(new Set(question.options).size).toBe(4);
    }
  });
});
