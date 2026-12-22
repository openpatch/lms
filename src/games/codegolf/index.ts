import { codeGolfScore, codegolfSpec } from "../../../shared/games/codegolf";
import { defineGame } from "../../lib/game-registry";
import { CodeGolf, RoundSummary, Summary } from "./CodeGolf";
import RulesExample from "./RulesExample";

export default defineGame(
  codegolfSpec,
  Object.fromEntries(
    codegolfSpec.stages.map((stage) => [
      stage.id,
      {
        Component: CodeGolf,
        RulesExample,
        questionless: true,
        scorePlayer: codeGolfScore,
        RoundSummary,
        ClassSummary: Summary,
      },
    ]),
  ),
);
