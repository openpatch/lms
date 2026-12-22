import { describe, expect, it } from "vitest";
import codegolf, { solutions } from "../../../server/games/codegolf";
import { defaultGameSettings, type StageRoundData } from "../../../shared/framework";
import {
  codeGolfScore,
  codeHoles,
  codegolfSpec,
  harness,
  ruleError,
  size,
  sizePoints,
  type CodeGolfRound,
} from "../../../shared/games/codegolf";
import type { LobbyState } from "../../../shared/types";
import { judge } from "./judge";

const hello = codeHoles.find((hole) => hole.id === "hello")!;

describe("holes", () => {
  it.each(codeHoles.map((hole) => [hole.id, hole] as const))(
    "%s: start program and solution pass, and the solution is shorter",
    async (id, hole) => {
      expect(await judge(hole.start, hole.tests)).toMatchObject({ passed: true });
      expect(await judge(solutions[id], hole.tests)).toMatchObject({ passed: true });
      expect(size(solutions[id])).toBeLessThan(size(hole.start));
      // Without a second input, printing the answer would do.
      if (hole.tests[0].args.length > 0) expect(hole.tests.length).toBeGreaterThan(1);
    },
  );

  it("start short and get longer every round", () => {
    const sizes = codeHoles.map((hole) => size(hole.start));
    expect(sizes[0]).toBeLessThan(100);
    sizes.slice(1).forEach((length, i) => expect(length).toBeGreaterThan(sizes[i]));
  });
});

describe("judge", () => {
  const print = (code: string, expected: string, args: string[] = []) =>
    judge(code, [{ args, expected }]);

  it("reports wrong output, exceptions and endless loops", async () => {
    expect((await print("void main(){IO.println(1);}", "2")).results[0]).toMatchObject({
      passed: false,
      output: "1\n",
    });
    expect((await print("void main(String[]a){IO.println(a[0]);}", "")).results[0].exception).toBeTruthy();
    expect((await print("void main(){for(;;);}", "")).results[0].stopped).toBe(true);
  });

  it("points a compile error at the player's own column", async () => {
    const verdict = await print('void main(){IO.println("a"+1+x);}', "");
    expect(verdict.compileError).toMatchObject({ line: 1, column: 30 });
  });

  it("runs a main next to a field, without arguments, and with a sign before a digit", async () => {
    expect(await print("int i;void main(){for(;i<2;)IO.println(i++);}", "0\n1")).toMatchObject({ passed: true });
    expect(await print('void main(){IO.println("a"+1);}', "a1", ["x"])).toMatchObject({ passed: true });
  });

  it("hands arguments over whatever is in them", async () => {
    for (const parameter of ["String[]a", "String a[]", "String...a"])
      expect(
        await print(`void main(${parameter}){IO.println(a[0]);}`, 'a "b" \\ c', ['a "b" \\ c']),
      ).toMatchObject({ passed: true });
  });
});

describe("rules", () => {
  it.each([
    ["IO.println(1);", "main"],
    ["// void main(\nIO.println(1);", "main"],
    ["void main(){println(1);}", "println"],
    ['void main(){IO.println("""\nx\n""");}', "textBlock"],
    ['void main(){var s="";if(s=="")IO.println(1);}', "compare"],
    ["void main(){for(int i;i<3;)IO.println(i++);}", "uninitialised"],
    ["void main(){int a=1,s;s+=a;}", "uninitialised"],
    ["void main(){for(int n=6;n>1;n=n%2<1?n/2:3*n+1)IO.println(n);}", "forTernary"],
  ])("turns down %s", (code, rule) => expect(ruleError(code)).toBe(rule));

  it.each([
    "int i;void main(){IO.println(i);}",
    "void main(){int a=1,t;t=a;IO.println(t);}",
    'void main(){IO.println("println(1) == ");}',
    "void main(){for(int x:new int[]{1,2})IO.println(x);}",
    "int f(int a,int b){return a+b;}void main(){IO.println(f(1,2));}",
    "void main(){System.out.println(1);}",
    "void main(){for(int i=0;i<3;i++)IO.println(i<1?1:2);}",
  ])("lets %s through", (code) => expect(ruleError(code)).toBeNull());

  it("counts every character, but not the space around the program", () => {
    expect(size("\n a b\r\nc ")).toBe(5);
  });

  it("maps positions behind an inserted space back", () => {
    const { source, locate } = harness('"a"+1+x', []);
    expect(source.startsWith('"a"+ 1+x\n')).toBe(true);
    expect(locate(1, 8)).toEqual({ line: 1, column: 7 });
    expect(locate(2, 1)).toBeNull();
  });
});

describe("a round", () => {
  function lobby() {
    const state: LobbyState = {
      code: "GOLF",
      gameId: "codegolf",
      hostId: "host",
      players: ["host", "a", "b"].map((id) => ({
        id,
        name: id,
        isHost: id === "host",
        score: 0,
        crowns: 0,
        connected: true,
      })),
      phase: "playing",
      gameData: null,
      settings: { ...defaultGameSettings(codegolfSpec), stages: ["hello"] },
      countdownEndsAt: null,
    };
    state.gameData = codegolf.onStart!(state);
    return state;
  }
  const send = (state: LobbyState, id: string, code: unknown) =>
    codegolf.onMessage!(state, { action: "codegolf", code }, { id } as never);

  it("only takes a shorter program that keeps the rules", () => {
    const state = lobby();
    const { best } = (state.gameData as StageRoundData).extra as unknown as CodeGolfRound;
    expect(send(state, "a", hello.start)).toBeUndefined();
    expect(send(state, "a", 5)).toBeUndefined();
    expect(send(state, "a", "IO.println(1);")).toBeUndefined();
    expect(send(state, "a", solutions.hello + "//")).toBeDefined();
    expect(send(state, "a", solutions.hello)).toBeDefined();
    expect(send(state, "a", solutions.hello + "//")).toBeUndefined();
    expect(best.a).toBe(solutions.hello);
    expect(codeGolfScore(state.gameData as StageRoundData, "a")).toBe(100);
    expect(codeGolfScore(state.gameData as StageRoundData, "b")).toBe(0);
  });

  it("never sends the solution, nor a player anybody else's program", () => {
    const state = lobby();
    const program = solutions.hello + "//";
    send(state, "a", program);
    const view = () =>
      (codegolf.forViewer!(state, "b") as StageRoundData).extra as unknown as CodeGolfRound;
    for (const phase of ["playing", "round-finished"] as const) {
      state.phase = phase;
      expect(view()).toMatchObject({ best: {}, record: size(program) });
      expect(JSON.stringify(view())).not.toContain("void main");
    }
    // The host's copy: the class's programs, and still not ours.
    const host = JSON.parse(JSON.stringify(state.gameData)) as StageRoundData;
    expect(Object.keys(host.extra).sort()).toEqual(["best", "hole", "par", "record"]);
  });

  it("measures the points against the shortest program in the class", () => {
    expect([200, 199, 150, 100].map((n) => sizePoints(n, 200, 100))).toEqual([0, 1, 50, 100]);
    // Would round to 100.
    expect(sizePoints(101, 500, 100)).toBe(99);

    const state = lobby();
    const score = (id: string) => codeGolfScore(state.gameData as StageRoundData, id);
    send(state, "a", solutions.hello + "//");
    expect(score("a")).toBe(100);
    send(state, "b", solutions.hello);
    expect(score("b")).toBe(100);
    expect(score("a")).toBeLessThan(100);
    send(state, "a", solutions.hello);
    expect([score("a"), score("b")]).toEqual([100, 100]);
  });
});
