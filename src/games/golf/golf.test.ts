import { describe, expect, it } from "vitest";
import { frontier, generate, handler } from "../../../server/games/golf";
import {
  commands,
  golfScore,
  parRange,
  parse,
  repeated,
  solved,
  step,
  term,
  trace,
} from "../../../shared/games/golf";
import type { StageRoundData } from "../../../shared/framework";

describe("Golf", () => {
  for (const kind of [
    "word",
    "cargo",
    "number",
    "knight",
    "putt",
    "bits",
  ] as const) {
    it(kind + " has a playable example at every par", () => {
      const [low, high] = parRange[kind];
      for (let par = low; par <= high; par++) {
        const puzzle = generate(kind, par);
        const ops = puzzle.solution!.split(" ");
        const path = trace(puzzle, ops);
        expect(ops).toHaveLength(par);
        expect(path).toHaveLength(par + 1);
        expect(path.slice(0, -1).some((s) => solved(puzzle, s))).toBe(false);
        expect(solved(puzzle, path[par])).toBe(true);
      }
    });
  }
  it("only sets goals that take some thought", () => {
    for (const kind of ["number", "word", "bits", "cargo"] as const) {
      const [low, high] = parRange[kind];
      for (let par = low; par <= high; par++) {
        for (let i = 0; i < 10; i++) {
          const puzzle = generate(kind, par);
          const goal = frontier(kind, puzzle.start, par).find(
            ({ state }) => state === puzzle.goal,
          )!;
          // No shortest program is one command repeated, or above par 3
          // two blocks of them.
          expect(goal.runs).toBeGreaterThanOrEqual(par <= 3 ? 2 : 3);
          for (const op of commands[kind])
            expect(
              solved(puzzle, trace(puzzle, Array(par).fill(op)).at(-1)!),
            ).toBe(false);
          if (kind === "cargo") expect(puzzle.goal).toMatch(/^\/\/[A-G]+\//);
        }
      }
    }
    // `QL QL QL QL FIRST` reaches "//ABCD" in two blocks: it does not count.
    const start = "ABCD///";
    const easy = frontier("cargo", start, 5).find(
      ({ state }) => state === "///ABCD",
    );
    expect(easy?.runs).toBe(2);
  });
  it("uses a queue front, stack top and list cursor", () => {
    const p = {
      kind: "cargo" as const,
      start: "ABC///",
      goal: "//BC/A",
      par: 6,
    };
    expect(trace(p, "QS QL SL FIRST NEXT QL".split(" ")).at(-1)).toBe("//BC/A");
    expect(step("cargo", "//BC/A", "LQ")).toBe("A//BC/");
    expect(step("cargo", "//BC/", "LQ")).toBeUndefined();
    expect(step("cargo", "ABC///", "SQ")).toBeUndefined();
  });
  it("rolls the ball until a wall, a bunker or the hole stops it", () => {
    // 3×3 greens, row by row
    expect(step("putt", "O.." + "..." + "..H", "RIGHT")).toBe(
      "..O" + "..." + "..H",
    );
    expect(step("putt", "O#." + "..." + "..H", "RIGHT")).toBe(
      "O#." + "..." + "..H",
    );
    expect(step("putt", "O.s" + "..." + "..H", "RIGHT")).toBe(
      "..B" + "..." + "..H",
    );
    expect(step("putt", "..B" + "..." + "..H", "DOWN")).toBe(
      "..s" + "..." + "..O",
    );
    expect(step("putt", "OH." + "..." + "...", "RIGHT")).toBe(
      ".O." + "..." + "...",
    );
    // Sunk is sunk.
    expect(step("putt", ".O." + "..." + "...", "LEFT")).toBeUndefined();
  });
  it("shifts, inverts and counts bits in a byte", () => {
    expect(step("bits", "10010110", "SHL")).toBe("00101100");
    expect(step("bits", "10010110", "SHR")).toBe("01001011");
    expect(step("bits", "10010110", "NOT")).toBe("01101001");
    expect(step("bits", "11111111", "INC")).toBe("00000000");
  });
  it("reads the number commands in maths notation as well as typed", () => {
    expect(parse("·2 ×3 :2 ÷2 −1 ·(−1) ×(−1) +1")).toEqual(
      "*2 *3 /2 /2 -1 NEG NEG +1".split(" "),
    );
    expect(parse(" *2  neg ")).toEqual(["*2", "NEG"]);
  });
  it("keeps a hidden par from the players until the round is over", () => {
    const stage = handler("minigolf", "putt");
    const ctx = { round: 1, totalRounds: 1, players: [] };
    const shown = stage.createExtra!({
      ...ctx,
      settings: { par: 3, showPar: true },
    });
    expect(stage.extraForPlayer!(shown, "a", false).par).toBe(3);
    const secret = stage.createExtra!({
      ...ctx,
      settings: { par: 3, showPar: false },
    });
    expect(stage.extraForPlayer!(secret, "a", false).par).toBeUndefined();
    expect(stage.extraForPlayer!(secret, "a", true).par).toBe(3);
  });
  it("names results the golf way", () => {
    expect(term(4, 4).name).toBe("par");
    expect(term(5, 4).name).toBe("bogey");
    expect(term(6, 4).name).toBe("double");
    expect(term(9, 4)).toEqual({ over: 5, name: "over" });
  });
  it("rejects illegal instructions and moves", () => {
    expect(step("number", "3", "/2")).toBeUndefined();
    expect(step("number", "500", "*2")).toBeUndefined();
    expect(step("knight", "A1 B3", "B2")).toBeUndefined();
    expect(step("word", "ABC", "DELETE")).toBeUndefined();
  });
  it("rejects programs that waste a stroke by returning to an earlier state", () => {
    expect(repeated(["1", "2", "4"])).toBe(0);
    expect(repeated(["1", "2", "1", "2"])).toBe(2);
    // FIRST with the cursor already at the start changes nothing.
    expect(step("cargo", "AB///CD", "FIRST")).toBe("AB///CD");
    const stage = handler("minigolf", "putt");
    const settings = { par: 1, bonus: 20 };
    const ctx = { round: 1, totalRounds: 1, players: [], settings };
    // 3×3: a wall left of the ball, the hole at the right end of the row.
    const data = {
      settings,
      extra: {
        kind: "putt",
        start: "#OH" + "..." + "...",
        goal: "",
        par: 1,
        solution: "RIGHT",
        best: {},
      },
    } as unknown as StageRoundData;
    const play = (id: string, code: string) =>
      stage.onAction!(data, { action: "golf", code }, id, ctx);
    expect(play("a", "LEFT RIGHT")).toBe(false); // into the wall: no move
    expect(play("a", "DOWN UP RIGHT")).toBe(false); // there and back again
    expect(play("a", "DOWN RIGHT UP")).toBe(true); // a real detour
    expect(play("b", "RIGHT")).toBe(true);
  });
  it("grades on the server, protects records and only reveals the solution after play", () => {
    const stage = handler("warmup", "number");
    const settings = { par: 3, bonus: 20 };
    const ctx = { round: 1, totalRounds: 1, players: [], settings };
    const data = {
      settings,
      extra: {
        kind: "number",
        start: "1",
        goal: "8",
        par: 3,
        solution: "*2 *2 *2",
        best: {},
      },
    } as unknown as StageRoundData;
    const play = (id: string, code: string) =>
      stage.onAction!(data, { action: "golf", code }, id, ctx);
    expect(play("a", "*2 *2")).toBe(false);
    expect(play("a", "*2 *2 *2 BAD")).toBe(false);
    expect(play("a", "*2 *2 *2")).toBe(true);
    expect(golfScore(data, "a")).toBe(100);
    expect(play("a", "-1 +1 *2 *2 *2")).toBe(false);
    expect(play("b", " *2  *2 *2 ")).toBe(true);
    expect(golfScore(data, "a")).toBe(80);
    const view = stage.extraForPlayer!(data.extra, "a", false);
    expect(view.solution).toBeUndefined();
    expect(view.best).toEqual({ a: "*2 *2 *2" });
    expect(golfScore({ ...data, extra: view }, "a")).toBe(80);
    expect(play("b", "+1 *2 *2")).toBe(true);
    expect(golfScore(data, "a")).toBe(100);
    expect(data.extra.record).toBe(3);
    // A unique program one stroke over par beats a shared one at par…
    expect(play("c", "*2 *2 *2")).toBe(true);
    expect(play("d", "*2 *2 +1 *2")).toBe(false); // 1 → 2 → 4 → 5 → 10, not 8
    expect(play("d", "+1 +1 +1 +1 *2")).toBe(false); // 5 → 10
    expect(play("d", "*3 +1 *2")).toBe(true); // 1 → 3 → 4 → 8
    expect(play("e", "+1 *2 +1 +1 *2")).toBe(false);
    expect(play("e", "+1 +1 +1 *2")).toBe(true); // 4 strokes, unique
    expect(golfScore(data, "a")).toBe(80); // par, shared with c
    expect(golfScore(data, "e")).toBe(88); // par + 1, unique
    // Without the bonus, shorter always wins.
    expect(
      golfScore({ ...data, settings: { ...settings, bonus: 0 } }, "e"),
    ).toBe(88);
    expect(
      golfScore({ ...data, settings: { ...settings, bonus: 0 } }, "a"),
    ).toBe(100);
    expect(stage.extraForPlayer!(data.extra, "a", true).solution).toBe(
      "*2 *2 *2",
    );
  });
});
