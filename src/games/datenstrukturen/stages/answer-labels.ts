import i18n from "../../../i18n";
import {
  choiceKey,
  type GrenzfallQuestion,
  type WahlQuestion,
} from "../../../../shared/games/datenstrukturen";

/**
 * What a stored answer means for the host's debrief. Both choice stations
 * store the index of the picked option, and their options are i18n keys —
 * a column of indices would say nothing on the projector.
 */

export function wahlLabel(question: WahlQuestion, answer: string): string {
  const option = question.options[Number(answer)];
  return option ? i18n.t(choiceKey(option)) : answer;
}

export function grenzfallLabel(question: GrenzfallQuestion, answer: string): string {
  const key = question.optionKeys[Number(answer)];
  return key ? i18n.t(key) : answer;
}
