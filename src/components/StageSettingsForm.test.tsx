import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import axe from "axe-core";
import { afterEach, expect, it, vi } from "vitest";
import { defaultGameSettings } from "../../shared/framework";
import { validateGameSpecs } from "../../shared/games";
import { codegolfSpec } from "../../shared/games/codegolf";
import "../i18n";
import { getGame } from "../lib/game-registry";
import StageSettingsForm from "./StageSettingsForm";

afterEach(cleanup);

const [first, second] = codegolfSpec.sets!;

it("starts a game that has sets with the first one, and any other with every stage", () => {
  expect(defaultGameSettings(codegolfSpec).stages).toEqual(first.stages);
  const golf = getGame("golf")!;
  expect(defaultGameSettings(golf).stages).toEqual(golf.stages.map((stage) => stage.id));
});

it("picks a set and leaves the settings of the stages alone", async () => {
  const onChange = vi.fn();
  const settings = defaultGameSettings(codegolfSpec);
  settings.stageSettings.counting.duration = 300;
  const { container } = render(
    <StageSettingsForm game={getGame("codegolf")!} settings={settings} onChange={onChange} />,
  );
  const buttons = screen.getAllByRole("button");
  // Every set, and all stages.
  expect(buttons).toHaveLength(codegolfSpec.sets!.length + 1);
  expect(buttons.map((button) => button.getAttribute("aria-pressed") === "true")).toEqual(
    buttons.map((_, i) => i === 0),
  );
  fireEvent.click(buttons[1]);
  expect(onChange).toHaveBeenCalledWith({ ...settings, stages: second.stages });

  const { violations } = await axe.run(container.querySelector('[role="group"]')!, {
    rules: { "color-contrast": { enabled: false }, region: { enabled: false } },
  });
  expect(violations.map((violation) => violation.id)).toEqual([]);
});

it("offers no sets for a game without any", () => {
  const golf = getGame("golf")!;
  render(<StageSettingsForm game={golf} settings={null} onChange={() => {}} />);
  expect(screen.queryAllByRole("button")).toEqual([]);
});

it("refuses a set with an unknown stage or out of order", () => {
  for (const stages of [[], ["nope"], [...first.stages].reverse()]) {
    const codegolf = { ...codegolfSpec, sets: [{ ...first, stages }] };
    expect(() => validateGameSpecs({ codegolf })).toThrow(/in play order/);
  }
});
