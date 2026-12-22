import { useTranslation } from "react-i18next";
import type { UmwandelnQuestion } from "../../../../shared/games/prozent";
import type { StageProps } from "../../../lib/game-registry";
import MathTex from "../../../components/Math";

const OPTION_CLASS =
  "px-5 py-4 rounded-xl border-2 border-gray-200 bg-white hover:border-game-400 " +
  "hover:bg-game-50 transition-colors text-gray-700";

/** One value as Bruch, Dezimalzahl or Prozent — and the same value in another form. */
export default function UmwandelnStage({ question, submit }: StageProps<UmwandelnQuestion>) {
  const { t } = useTranslation();
  if (!question) return null;

  return (
    <div className="flex w-full flex-col items-center gap-6">
      <div key={question.id} className="animate-question-in flex flex-col items-center gap-3">
        <MathTex tex={question.given} className="text-5xl text-game-ink" />
        <p className="text-gray-500">
          {t("games.prozent.prompts.umwandeln", {
            form: t(`games.prozent.forms.${question.targetKind}`),
          })}
        </p>
      </div>

      <div className="grid w-full max-w-xl grid-cols-2 gap-3">
        {question.options.map((option, index) => (
          <button
            key={index}
            onClick={() => submit(String(index))}
            className={OPTION_CLASS}
            aria-label={t("games.prozent.optionLabel", { n: index + 1 })}
          >
            <MathTex tex={option} className="text-2xl" />
          </button>
        ))}
      </div>
    </div>
  );
}

export function UmwandelnRulesExample() {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center gap-2">
      <MathTex tex={"\\frac{3}{4} = 0{,}75 = 75\\,\\%"} className="text-2xl text-game-ink" />
      <p className="text-sm text-gray-400">{t("games.prozent.rulesHelpUmwandeln")}</p>
    </div>
  );
}
