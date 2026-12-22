import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { SchaetzenQuestion } from "../../../../shared/games/prozent";
import type { StageProps } from "../../../lib/game-registry";
import GameButton from "../../../components/GameButton";
import { StageActionBar } from "../../../components/StageShell";
import Schaetzbild from "../components/Schaetzbild";
import Streifen from "../components/Streifen";
import { revealMarks } from "./reveal-marks";

/**
 * How much of the picture is coloured? The player sets a slider and sends it.
 * Once revealed, a Prozentstreifen under the picture shows the estimate beside
 * the true share — whatever the picture was, the strip is where it is read off.
 */
export default function SchaetzenStage({
  question,
  submit,
  revealed,
  data,
  playerId,
}: StageProps<SchaetzenQuestion>) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState<{ questionId: number; value: number } | null>(null);

  if (!question) return null;

  const value = draft && draft.questionId === question.id ? draft.value : 50;
  const given = data.answers[playerId]?.[question.id];
  const estimate = given ? Number(given.answer) : value;

  return (
    <div className="flex w-full flex-col items-center gap-4">
      <p className="text-lg font-medium text-gray-800">
        {t(`games.prozent.prompts.schaetzen_${question.form}`)}
      </p>

      <div key={question.id} className="animate-question-in flex w-full justify-center">
        <Schaetzbild question={question} label={t(`games.prozent.formen.${question.form}`)} />
      </div>

      {revealed && (
        <Streifen
          percent={question.percent}
          marks={revealMarks(question, estimate)}
          label={t("games.prozent.streifenLabel")}
        />
      )}

      {!revealed && (
        // Narrower than any picture on purpose: a slider as wide as the strip
        // could be dragged to the coloured edge without estimating anything.
        <div className="flex w-full max-w-56 flex-col items-center gap-1">
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={value}
            onChange={(e) => setDraft({ questionId: question.id, value: Number(e.target.value) })}
            className="w-full accent-[var(--game-solid)]"
            aria-label={t("games.prozent.estimateLabel")}
          />
          <span className="text-3xl font-bold text-game-ink">{value} %</span>
        </div>
      )}

      {!revealed && (
        <StageActionBar>
          <GameButton onClick={() => submit(String(value))}>{t("game.submit")}</GameButton>
        </StageActionBar>
      )}
    </div>
  );
}

/** Three of the pictures, so the rules screen shows that the form changes. */
export function SchaetzenRulesExample() {
  const { t } = useTranslation();
  const examples: SchaetzenQuestion[] = [
    { id: 0, form: "torte", percent: 30, seed: 1 },
    { id: 1, form: "glas", percent: 60, seed: 1 },
    { id: 2, form: "punkte", percent: 25, seed: 7, total: 20, marked: 5 },
  ];
  return (
    <div className="flex w-full flex-col items-center gap-2">
      <div className="flex w-full max-w-md justify-center gap-3">
        {examples.map((example) => (
          <div key={example.id} className="w-1/3">
            <Schaetzbild question={example} label={t(`games.prozent.formen.${example.form}`)} />
          </div>
        ))}
      </div>
      <p className="text-sm text-gray-400">{t("games.prozent.rulesHelpSchaetzen")}</p>
    </div>
  );
}
