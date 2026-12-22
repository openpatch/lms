import { prozentSpec } from "../../../shared/games/prozent";
import { defineGame } from "../../lib/game-registry";
import SchaetzenStage, { SchaetzenRulesExample } from "./stages/Schaetzen";
import UmwandelnStage, { UmwandelnRulesExample } from "./stages/Umwandeln";
import RechnenStage, {
  AenderungRulesExample,
  RechnenRulesExample,
  ZinsenRulesExample,
} from "./stages/Rechnen";
import GemischtStage, { GemischtRulesExample } from "./stages/Gemischt";
import { GemischtReview, RechnenReview, SchaetzenReview, UmwandelnReview } from "./stages/reviews";
import {
  gemischtAnswerLabel,
  schaetzenAnswerLabel,
  umwandelnAnswerLabel,
} from "./stages/answer-labels";

// The computing stations share one component: a sentence and a number.
// They lend the calculator — from year 7 the TI-30 X Plus is allowed, and the
// point of the station is choosing the right calculation, not long division.
const rechnen = {
  Component: RechnenStage,
  Review: RechnenReview,
  revealMs: 2500,
  calculator: true,
};

export default defineGame(prozentSpec, {
  schaetzen: {
    Component: SchaetzenStage,
    RulesExample: SchaetzenRulesExample,
    Review: SchaetzenReview,
    answerLabel: schaetzenAnswerLabel,
    // Hold the strip with both marks on it: how far off was the estimate?
    revealMs: 2000,
  },
  umwandeln: {
    Component: UmwandelnStage,
    RulesExample: UmwandelnRulesExample,
    Review: UmwandelnReview,
    answerLabel: umwandelnAnswerLabel,
  },
  prozentsatz: { ...rechnen, RulesExample: RechnenRulesExample },
  prozentwert: { ...rechnen, RulesExample: RechnenRulesExample },
  grundwert: { ...rechnen, RulesExample: RechnenRulesExample },
  gemischt: {
    Component: GemischtStage,
    RulesExample: GemischtRulesExample,
    Review: GemischtReview,
    answerLabel: gemischtAnswerLabel,
  },
  aenderung: { ...rechnen, RulesExample: AenderungRulesExample },
  zinsen: { ...rechnen, RulesExample: ZinsenRulesExample },
});
