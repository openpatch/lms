import { useTranslation } from "react-i18next";
import { choiceKey, type WahlQuestion } from "../../../../shared/games/datenstrukturen";
import type { StageProps } from "../../../lib/game-registry";
import Icon from "../../../components/icons";

/** Which choice id gets which little drawing on the buttons. */
const CHOICE_ICON: Record<string, string> = {
  schlange: "waves",
  stapel: "stack",
  liste: "rect",
  zweiSchlangen: "waves",
  zweiStapel: "stack",
};

/**
 * Wahl — "Wer kommt als Nächstes dran?": a situation, and the structures to
 * pick from. The Leitfrage of the chapter is the prompt.
 */
export default function WahlStage({ question, submit }: StageProps<WahlQuestion>) {
  const { t } = useTranslation();
  if (!question) return null;

  return (
    <div
      key={question.id}
      className="animate-question-in flex w-full max-w-xl flex-col items-center gap-6"
    >
      <p className="text-center text-xl font-medium text-gray-800">{t(question.situationKey)}</p>

      <p className="text-center text-sm text-gray-500">
        {t("games.datenstrukturen.wahlPrompt")}
      </p>

      <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-2">
        {question.options.map((option, index) => (
          <button
            key={option}
            type="button"
            onClick={() => submit(String(index))}
            className="flex items-center gap-3 rounded-xl border-2 border-game-200 bg-game-50 px-4 py-3 text-left text-lg font-semibold text-game-ink transition-all hover:scale-[1.02] hover:border-game-solid active:scale-95"
          >
            <Icon name={CHOICE_ICON[option] ?? "box"} className="text-2xl shrink-0" />
            {t(choiceKey(option))}
          </button>
        ))}
      </div>
    </div>
  );
}

/** The rules picture: one of the chapter's situations with its answer marked. */
export function WahlRulesExample() {
  const { t } = useTranslation();
  const options = ["schlange", "stapel", "liste"] as const;
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-3">
      <p className="text-center text-sm text-gray-700">
        {t("games.datenstrukturen.situations.drucker")}
      </p>
      <div className="grid w-full grid-cols-1 gap-1.5">
        {options.map((option) => (
          <span
            key={option}
            className={`rounded-lg border-2 px-3 py-1.5 text-left text-sm font-semibold ${
              option === "schlange"
                ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                : "border-gray-200 bg-white text-gray-500"
            }`}
          >
            {t(choiceKey(option))}
          </span>
        ))}
      </div>
      <p className="text-xs text-gray-400">{t("games.datenstrukturen.why.situations.drucker")}</p>
    </div>
  );
}
