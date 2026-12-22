import { createElement } from "react";
import {
  golfSpec,
  golfScore,
  holes,
  parHidden,
  type Kind,
} from "../../../shared/games/golf";
import type { StageRoundData } from "../../../shared/framework";
import { defineGame } from "../../lib/game-registry";
import { Golf, RoundSummary, Summary } from "./Golf";
import Legend from "./Legend";

/**
 * The live score. While par is hidden it stays at 0 on every device: points
 * fall by 12 for each stroke over par, so a score on the host's projector
 * would tell the class what par is. The points come with the round's end.
 */
function scorePlayer(data: StageRoundData, id: string) {
  return parHidden(data) ? 0 : golfScore(data, id);
}

/** The rules picture of a hole: every command on one small example. */
function rulesExample(kind: Kind) {
  const RulesExample = () => createElement(Legend, { kind });
  return RulesExample;
}

export default defineGame(
  golfSpec,
  Object.fromEntries(
    holes.map(([id, kind]) => [
      id,
      {
        Component: Golf,
        RulesExample: rulesExample(kind),
        questionless: true,
        scorePlayer,
        RoundSummary,
        ClassSummary: Summary,
      },
    ]),
  ),
);
