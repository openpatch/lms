import { useTranslation } from "react-i18next";
import {
  choiceKey,
  type AblaufQuestion,
  type GrenzfallQuestion,
  type WahlQuestion,
} from "../../../../shared/games/datenstrukturen";
import type { StageReviewProps } from "../../../lib/game-registry";
import { Given, Solution } from "../../../components/review-parts";
import CodeBlock, { CodeLine } from "../components/CodeBlock";
import Structure from "../components/Structure";

/**
 * What a player sees once the round is over. Every station of this game
 * brings a review row: the situation or listing, what was put, and — when
 * that was not it — what it was and why.
 */

/** Wahl: the situation, the picked structure, the right one, the reason. */
export function WahlReview({ question, answer }: StageReviewProps<WahlQuestion>) {
  const { t } = useTranslation();
  const chosen = answer ? question.options[Number(answer.answer)] : undefined;
  return (
    <>
      <p className="text-sm text-gray-800">{t(question.situationKey)}</p>
      <Given answer={answer}>
        {chosen ? t(choiceKey(chosen)) : undefined}
      </Given>
      {!answer?.correct && (
        <>
          <Solution>{t(choiceKey(question.options[question.answerIndex]))}</Solution>
          <p className="text-xs text-gray-500">{t(question.reasonKey)}</p>
        </>
      )}
    </>
  );
}

/** Ablauf: the listing, the structure after the last step, the outputs. */
export function AblaufReview({ question, answer }: StageReviewProps<AblaufQuestion>) {
  const lastStep = question.steps[question.steps.length - 1];
  return (
    <>
      <CodeBlock lines={question.code} compact />
      {lastStep && (
        <Structure kind={question.kind} elements={lastStep.elements} current={lastStep.current} />
      )}
      <Given answer={answer} />
      {!answer?.correct && (
        <Solution>
          <span className="font-mono">{question.expected.join(" ")}</span>
        </Solution>
      )}
    </>
  );
}

/** Grenzfaelle: the setup, the asked call, the picked outcome, the right one. */
export function GrenzfaelleReview({ question, answer }: StageReviewProps<GrenzfallQuestion>) {
  const { t } = useTranslation();
  const chosen = answer ? question.optionKeys[Number(answer.answer)] : undefined;
  return (
    <>
      <CodeBlock lines={question.setupCode} compact>
        <p className="border-t border-gray-100 px-4 py-1 font-mono text-sm text-gray-800">
          <CodeLine text={question.callCode} />
        </p>
      </CodeBlock>
      <p className="text-sm text-gray-800">{t(question.promptKey)}</p>
      <Given answer={answer}>{chosen ? t(chosen) : undefined}</Given>
      {!answer?.correct && (
        <>
          <Solution>{t(question.optionKeys[question.answerIndex])}</Solution>
          <p className="text-xs text-gray-500">{t(question.reasonKey)}</p>
        </>
      )}
    </>
  );
}
