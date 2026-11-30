/**
 * The datenstrukturen game's rounds, built many times over by the server
 * handler, plus the two contracts the stages lean on: the code listings must
 * render character for character (a tokenizer that drops punctuation prints
 * `stapelpush"Finn"`), and the simulator must reproduce the chapter's own
 * worked examples.
 */
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { gameHandlers } from "../../../server/games";
import { defaultGameSettings, type StageRoundData } from "../../../shared/framework";
import {
  datenstrukturenSpec,
  runTrace,
  type AblaufQuestion,
  type GrenzfallQuestion,
  type SpielwieseEvent,
  type SpielwieseExtra,
  type WahlQuestion,
} from "../../../shared/games/datenstrukturen";
import type { LobbyState } from "../../../shared/types";
import { CodeLine } from "./components/CodeBlock";

function round(stageId: string): StageRoundData {
  const settings = defaultGameSettings(datenstrukturenSpec);
  const state: LobbyState = {
    code: "TEST",
    gameId: datenstrukturenSpec.id,
    hostId: "host",
    players: [{ id: "host", name: "Host", isHost: true, score: 0, crowns: 0, connected: true }],
    phase: "playing",
    gameData: null,
    settings: { ...settings, stages: [stageId] },
    countdownEndsAt: null,
  };
  return gameHandlers[datenstrukturenSpec.id].onStart!(state) as StageRoundData;
}

const outs = (steps: { out?: string }[]) => steps.filter((s) => s.out !== undefined).map((s) => s.out);

describe("the simulator reproduces the chapter's worked examples", () => {
  it("Liste Einstieg: outputs Anna, Ben, Ben, Cem, false — list Anna, Dora, Cem", () => {
    const steps = runTrace("liste", [
      { m: "append", arg: "Anna" },
      { m: "append", arg: "Ben" },
      { m: "append", arg: "Cem" },
      { m: "toFirst" },
      { m: "getContent", print: true },
      { m: "next" },
      { m: "getContent", print: true },
      { m: "insert", arg: "Dora" },
      { m: "getContent", print: true },
      { m: "remove" },
      { m: "getContent", print: true },
      { m: "next" },
      { m: "hasAccess", print: true },
    ]);
    expect(outs(steps)).toEqual(["Anna", "Ben", "Ben", "Cem", "false"]);
    expect(steps.at(-1)!.elements).toEqual(["Anna", "Dora", "Cem"]);
    expect(steps.at(-1)!.current).toBe(-1);
  });

  it("Rückblick 1a: after the stack sequence top() gives A, only A remains", () => {
    const steps = runTrace("stapel", [
      { m: "push", arg: "A" },
      { m: "push", arg: "B" },
      { m: "push", arg: "C" },
      { m: "pop" },
      { m: "pop" },
      { m: "push", arg: "D" },
      { m: "pop" },
      { m: "top", print: true },
    ]);
    expect(outs(steps)).toEqual(["A"]);
    expect(steps.at(-1)!.elements).toEqual(["A"]);
  });

  it("Rückblick 1b: after the queue sequence front() gives D", () => {
    const steps = runTrace("schlange", [
      { m: "enqueue", arg: "A" },
      { m: "enqueue", arg: "B" },
      { m: "enqueue", arg: "C" },
      { m: "dequeue" },
      { m: "dequeue" },
      { m: "enqueue", arg: "D" },
      { m: "dequeue" },
      { m: "front", print: true },
    ]);
    expect(outs(steps)).toEqual(["D"]);
  });

  it("Rückblick 1c: getContent() gives C, the list is A, D, C", () => {
    const steps = runTrace("liste", [
      { m: "append", arg: "A" },
      { m: "append", arg: "B" },
      { m: "append", arg: "C" },
      { m: "toFirst" },
      { m: "next" },
      { m: "remove" },
      { m: "insert", arg: "D" },
      { m: "toLast" },
      { m: "getContent", print: true },
    ]);
    expect(outs(steps)).toEqual(["C"]);
    expect(steps.at(-1)!.elements).toEqual(["A", "D", "C"]);
  });

  it("Grenzfälle: top() on empty is null, insert without access does nothing, insert into empty keeps hasAccess false", () => {
    expect(outs(runTrace("stapel", [{ m: "top", print: true }]))).toEqual(["null"]);
    expect(runTrace("liste", [{ m: "append", arg: "A" }, { m: "insert", arg: "B" }]).at(-1)!.elements).toEqual(["A"]);
    const intoEmpty = runTrace("liste", [{ m: "insert", arg: "A" }, { m: "hasAccess", print: true }]);
    expect(intoEmpty.at(-1)!.elements).toEqual(["A"]);
    expect(outs(intoEmpty)).toEqual(["false"]);
  });
});

describe("generated rounds", () => {
  it("ablauf questions always have outputs to ask for, and forPlayer blanks them", () => {
    for (let attempt = 0; attempt < 30; attempt++) {
      const data = round("ablauf");
      for (const question of data.questions as AblaufQuestion[]) {
        expect(question.expected.length).toBeGreaterThan(0);
        const handler = gameHandlers[datenstrukturenSpec.id];
        void handler;
        const forPlayer = question; // blanked copy checked below via a fresh round
        expect(forPlayer.steps.length).toBeGreaterThan(0);
      }
      // The player's view blanks the answer key: check through forViewer.
      const state: LobbyState = {
        code: "TEST",
        gameId: datenstrukturenSpec.id,
        hostId: "host",
        players: [
          { id: "host", name: "Host", isHost: true, score: 0, crowns: 0, connected: true },
          { id: "player", name: "P", isHost: false, score: 0, crowns: 0, connected: true },
        ],
        phase: "playing",
        gameData: data,
        settings: defaultGameSettings(datenstrukturenSpec),
        countdownEndsAt: null,
      };
      const handler = gameHandlers[datenstrukturenSpec.id];
      const view = handler.forViewer!(state, "player") as StageRoundData<AblaufQuestion>;
      for (const question of view.questions) {
        expect(question.expected.every((value) => value === "")).toBe(true);
        expect(question.steps.every((step) => step.out === undefined)).toBe(true);
      }
    }
  });

  it("wahl and grenzfaelle questions hide the answer index from the player", () => {
    for (const stageId of ["wahl", "grenzfaelle"]) {
      const data = round(stageId);
      const state: LobbyState = {
        code: "TEST",
        gameId: datenstrukturenSpec.id,
        hostId: "host",
        players: [
          { id: "host", name: "Host", isHost: true, score: 0, crowns: 0, connected: true },
          { id: "player", name: "P", isHost: false, score: 0, crowns: 0, connected: true },
        ],
        phase: "playing",
        gameData: data,
        settings: defaultGameSettings(datenstrukturenSpec),
        countdownEndsAt: null,
      };
      const handler = gameHandlers[datenstrukturenSpec.id];
      const view = handler.forViewer!(state, "player") as StageRoundData<WahlQuestion | GrenzfallQuestion>;
      for (const question of view.questions) {
        expect((question as { answerIndex: number }).answerIndex).toBe(-1);
      }
    }
  });

  it("spielwiese events carry three distinct options and no answer key for the player", () => {
    const data = round("spielwiese");
    const extra = data.extra as unknown as SpielwieseExtra;
    expect(extra.events.length).toBeGreaterThan(0);
    for (const event of extra.events as SpielwieseEvent[]) {
      expect(new Set(event.options).size).toBe(3);
      expect(event.options[event.answerIndex]).toBeDefined();
      expect(event.elements.length).toBeGreaterThan(0);
    }
    const state: LobbyState = {
      code: "TEST",
      gameId: datenstrukturenSpec.id,
      hostId: "host",
      players: [
        { id: "host", name: "Host", isHost: true, score: 0, crowns: 0, connected: true },
        { id: "player", name: "P", isHost: false, score: 0, crowns: 0, connected: true },
      ],
      phase: "playing",
      gameData: data,
      settings: defaultGameSettings(datenstrukturenSpec),
      countdownEndsAt: null,
    };
    const view = gameHandlers[datenstrukturenSpec.id].forViewer!(state, "player") as StageRoundData;
    const viewExtra = view.extra as unknown as SpielwieseExtra;
    for (const event of viewExtra.events) {
      expect(event.answerIndex).toBe(-1);
      expect(event.elements).toEqual([]);
    }
  });

  it("every generated code line renders character for character", () => {
    for (let attempt = 0; attempt < 20; attempt++) {
      for (const stageId of ["ablauf", "spielwiese"]) {
        const data = round(stageId);
        const lines =
          stageId === "ablauf"
            ? (data.questions as AblaufQuestion[]).flatMap((q) => q.code)
            : ((data.extra as unknown as SpielwieseExtra).events as SpielwieseEvent[]).flatMap((e) => e.code);
        for (const line of lines) {
          const { container, unmount } = render(<CodeLine text={line} />);
          expect(container.textContent).toBe(line);
          unmount();
        }
      }
    }
  });
});
