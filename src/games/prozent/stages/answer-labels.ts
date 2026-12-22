import i18n from "../../../i18n";
import {
  GESUCHT_OPTIONS,
  type GemischtQuestion,
  type UmwandelnQuestion,
} from "../../../../shared/games/prozent";

/**
 * How the answer grids and the host's debrief read an answer of a choice
 * station: the option as it was shown rather than its index. The typed
 * stations need no label — their answers are the numbers as typed.
 */
export function umwandelnAnswerLabel(question: UmwandelnQuestion, answer: string): string {
  const option = question.options[Number(answer)];
  return option
    ? option
        .replace(/\\frac\{(\d+)\}\{(\d+)\}/, "$1/$2")
        .replace(/\{,\}/g, ",")
        .replace(/\\,\\%/, " %")
    : answer;
}

export function gemischtAnswerLabel(_question: GemischtQuestion, answer: string): string {
  const option = GESUCHT_OPTIONS[Number(answer)];
  return option ? i18n.t(`games.prozent.gesucht.${option}.name`) : answer;
}

export function schaetzenAnswerLabel(_question: unknown, answer: string): string {
  return `${answer} %`;
}
