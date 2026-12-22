import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { RechenQuestion } from "../../../../shared/games/prozent";
import type { StageProps } from "../../../lib/game-registry";
import GameButton from "../../../components/GameButton";
import Icon from "../../../components/icons";
import MathTex from "../../../components/Math";
import { StageActionBar } from "../../../components/StageShell";

const INPUT_CLASS =
  "w-36 px-3 py-2 text-2xl text-center border-2 border-game-300 rounded-lg " +
  "focus:border-game-solid focus:outline-none";

/**
 * A sentence with numbers in it and one number to type — the stations for
 * the three Grundaufgaben, the prozentuale Änderungen and the Zinsen.
 * Once revealed, the worked solution stands where the input was.
 */
export default function RechnenStage({
  question,
  submit,
  revealed,
  data,
  playerId,
}: StageProps<RechenQuestion>) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState<{
    questionId: number;
    value: string;
  } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, [question?.id]);

  if (!question) return null;

  const current =
    draft && draft.questionId === question.id ? draft : { questionId: question.id, value: "" };
  const given = data.answers[playerId]?.[question.id];

  const send = () => {
    if (!current.value.trim()) return;
    submit(current.value.trim());
  };

  return (
    <div className="flex w-full flex-col items-center gap-6">
      <div key={question.id} className="animate-question-in max-w-xl text-center">
        <Icon name={question.icon} className="mb-2 text-4xl" />
        <p className="text-xl font-medium text-gray-800">{t(question.textKey, question.params)}</p>
      </div>

      {revealed ? (
        <div className="flex flex-col items-center gap-2">
          <span
            className={`text-2xl font-semibold ${given?.correct ? "text-emerald-600" : "text-rose-500"}`}
          >
            {question.answer} {question.unit}
          </span>
          {question.solution && (
            <MathTex tex={question.solution} className="text-lg text-gray-600" />
          )}
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="text"
            inputMode="decimal"
            value={current.value}
            onChange={(e) => setDraft({ questionId: question.id, value: e.target.value })}
            onKeyDown={(e) => e.key === "Enter" && send()}
            placeholder="?"
            className={INPUT_CLASS}
            aria-label={t("games.prozent.answerLabel")}
          />
          {question.unit && <span className="text-2xl text-gray-600">{question.unit}</span>}
        </div>
      )}

      {!revealed && (
        <StageActionBar>
          <GameButton onClick={send} disabled={!current.value.trim()}>
            {t("game.submit")}
          </GameButton>
        </StageActionBar>
      )}
    </div>
  );
}

/** The three ways to the answer the hyperbook teaches: Dreisatz or formula. */
export function RechnenRulesExample() {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center gap-2">
      <MathTex
        tex={"W = G \\cdot p\\,\\% \\qquad p\\,\\% = \\frac{W}{G} \\qquad G = \\frac{W}{p\\,\\%}"}
        className="text-xl text-game-ink"
      />
      <p className="text-sm text-gray-400">{t("games.prozent.rulesHelpRechnen")}</p>
    </div>
  );
}

/** Wachstumsfaktor and Zinsen, the way the hyperbook's Merkkasten writes them. */
export function AenderungRulesExample() {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center gap-2">
      <MathTex
        tex={"\\text{neuer Wert} = \\text{alter Wert} \\cdot q \\qquad q = 1 + \\frac{p}{100}"}
        className="text-xl text-game-ink"
      />
      <p className="text-sm text-gray-400">{t("games.prozent.rulesHelpAenderung")}</p>
    </div>
  );
}

export function ZinsenRulesExample() {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center gap-2">
      <MathTex
        tex={"Z = K \\cdot p\\,\\% \\qquad K_n = K \\cdot q^n"}
        className="text-xl text-game-ink"
      />
      <p className="text-sm text-gray-400">{t("games.prozent.rulesHelpZinsen")}</p>
    </div>
  );
}
