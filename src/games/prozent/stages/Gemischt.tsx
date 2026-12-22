import { useTranslation } from "react-i18next";
import { GESUCHT_OPTIONS, type GemischtQuestion } from "../../../../shared/games/prozent";
import type { StageProps } from "../../../lib/game-registry";
import Icon from "../../../components/icons";

const OPTION_CLASS =
  "flex flex-col items-center gap-1 px-4 py-4 rounded-xl border-2 border-gray-200 bg-white " +
  "hover:border-game-400 hover:bg-game-50 transition-colors text-gray-700";

/** Welche Grundaufgabe? The sentence, and which of G, W and p % it asks for. */
export default function GemischtStage({ question, submit }: StageProps<GemischtQuestion>) {
  const { t } = useTranslation();
  if (!question) return null;

  return (
    <div className="flex w-full flex-col items-center gap-6">
      <div key={question.id} className="animate-question-in max-w-xl text-center">
        <Icon name={question.icon} className="mb-2 text-4xl" />
        <p className="text-xl font-medium text-gray-800">{t(question.textKey, question.params)}</p>
      </div>

      <p className="text-gray-500">{t("games.prozent.prompts.gemischt")}</p>

      <div className="grid w-full max-w-xl grid-cols-3 gap-3">
        {GESUCHT_OPTIONS.map((option, index) => (
          <button key={option} onClick={() => submit(String(index))} className={OPTION_CLASS}>
            <span className="text-2xl font-bold text-game-ink">
              {t(`games.prozent.gesucht.${option}.symbol`)}
            </span>
            <span className="text-sm">{t(`games.prozent.gesucht.${option}.name`)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function GemischtRulesExample() {
  const { t } = useTranslation();
  return (
    <p className="max-w-md text-center text-sm text-gray-400">
      {t("games.prozent.rulesHelpGemischt")}
    </p>
  );
}
