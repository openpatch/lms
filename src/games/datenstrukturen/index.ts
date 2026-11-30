import { datenstrukturenSpec } from "../../../shared/games/datenstrukturen";
import { defineGame } from "../../lib/game-registry";
import { liveScore } from "../../../shared/framework";
import WahlStage, { WahlRulesExample } from "./stages/Wahl";
import AblaufStage, { AblaufRulesExample } from "./stages/Ablauf";
import GrenzfaelleStage, { GrenzfaelleRulesExample } from "./stages/Grenzfaelle";
import SpielwieseStage, { SpielwieseRulesExample } from "./stages/Spielwiese";
import SpielwieseSummary from "./stages/SpielwieseSummary";
import { AblaufReview, GrenzfaelleReview, WahlReview } from "./stages/reviews";
import { grenzfallLabel, wahlLabel } from "./stages/answer-labels";

// The Spielwiese is a live station: there is no question list to review, the
// score comes from the round's tally, and the round ends with a summary.
const spielwieseLive = {
  questionless: true,
  scorePlayer: liveScore,
  RoundSummary: SpielwieseSummary,
};

export default defineGame(datenstrukturenSpec, {
  wahl: {
    Component: WahlStage,
    RulesExample: WahlRulesExample,
    Review: WahlReview,
    answerLabel: wahlLabel,
  },
  ablauf: {
    Component: AblaufStage,
    RulesExample: AblaufRulesExample,
    Review: AblaufReview,
    // Hold the finished run on screen: the structure after the last
    // operation next to the outputs it produced.
    revealMs: 2500,
  },
  grenzfaelle: {
    Component: GrenzfaelleStage,
    RulesExample: GrenzfaelleRulesExample,
    Review: GrenzfaelleReview,
    answerLabel: grenzfallLabel,
  },
  spielwiese: {
    ...spielwieseLive,
    Component: SpielwieseStage,
    RulesExample: SpielwieseRulesExample,
  },
});
