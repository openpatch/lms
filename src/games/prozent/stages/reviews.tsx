import { useTranslation } from "react-i18next";
import {
  GESUCHT_OPTIONS,
  type GemischtQuestion,
  type RechenQuestion,
  type SchaetzenQuestion,
  type UmwandelnQuestion,
  formatPercent,
} from "../../../../shared/games/prozent";
import type { StageReviewProps } from "../../../lib/game-registry";
import Icon from "../../../components/icons";
import MathTex from "../../../components/Math";
import { Given, Solution } from "../../../components/review-parts";
import Streifen from "../components/Streifen";
import Schaetzbild from "../components/Schaetzbild";
import { revealMarks } from "./reveal-marks";

/** The picture, small, and the strip with the estimate beside the true share. */
export function SchaetzenReview({ question, answer }: StageReviewProps<SchaetzenQuestion>) {
  const { t } = useTranslation();
  const estimate = answer ? Number(answer.answer) : null;
  return (
    <>
      <div className="w-40">
        <Schaetzbild question={question} label={t(`games.prozent.formen.${question.form}`)} />
      </div>
      <Streifen
        percent={question.percent}
        label={t("games.prozent.streifenLabel")}
        marks={revealMarks(question, estimate)}
      />
      <Given answer={answer}>{estimate != null ? `${estimate} %` : null}</Given>
      <Solution>{formatPercent(question.percent)}</Solution>
    </>
  );
}

export function UmwandelnReview({ question, answer }: StageReviewProps<UmwandelnQuestion>) {
  const picked = answer ? question.options[Number(answer.answer)] : undefined;
  return (
    <>
      <MathTex tex={question.given} className="text-lg text-gray-800" />
      <Given answer={answer}>{picked ? <MathTex tex={picked} /> : null}</Given>
      {!answer?.correct && question.answerIndex >= 0 && (
        <Solution>
          <MathTex tex={question.options[question.answerIndex]} />
        </Solution>
      )}
    </>
  );
}

/** The sentence, the typed number and — when it was not it — the worked solution. */
export function RechnenReview({ question, answer }: StageReviewProps<RechenQuestion>) {
  const { t } = useTranslation();
  return (
    <>
      <p className="text-sm text-gray-800">
        <Icon name={question.icon} className="mr-1" />
        {t(question.textKey, question.params)}
      </p>
      <Given answer={answer}>
        {answer ? (
          <>
            {answer.answer} {question.unit}
          </>
        ) : null}
      </Given>
      {!answer?.correct && question.answer && (
        <Solution>
          <MathTex tex={question.solution || `${question.answer}`} />
        </Solution>
      )}
    </>
  );
}

export function GemischtReview({ question, answer }: StageReviewProps<GemischtQuestion>) {
  const { t } = useTranslation();
  const picked = answer ? GESUCHT_OPTIONS[Number(answer.answer)] : undefined;
  return (
    <>
      <p className="text-sm text-gray-800">
        <Icon name={question.icon} className="mr-1" />
        {t(question.textKey, question.params)}
      </p>
      <Given answer={answer}>{picked ? t(`games.prozent.gesucht.${picked}.name`) : null}</Given>
      {!answer?.correct && question.answer && (
        <Solution>{t(`games.prozent.gesucht.${question.answer}.name`)}</Solution>
      )}
    </>
  );
}
