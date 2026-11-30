import { useTranslation } from "react-i18next";
import type { GrenzfallQuestion } from "../../../../shared/games/datenstrukturen";
import type { StageProps } from "../../../lib/game-registry";
import CodeBlock, { CodeLine } from "../components/CodeBlock";

/**
 * Grenzfaelle — one call in one edge situation: the listing up to the call,
 * the call itself, and the question of what it does. The Dokumentationen of
 * the Abitur classes are the rulebook here: `top()` on the empty stack gives
 * `null`, `pop()` on it does nothing, and so on.
 */
export default function GrenzfaelleStage({ question, submit }: StageProps<GrenzfallQuestion>) {
  const { t } = useTranslation();
  if (!question) return null;

  return (
    <div
      key={question.id}
      className="animate-question-in flex w-full max-w-xl flex-col items-center gap-4"
    >
      <CodeBlock lines={question.setupCode}>
        <p className="border-t border-gray-100 px-4 py-2 font-mono text-sm text-gray-800">
          <CodeLine text={question.callCode} />
        </p>
      </CodeBlock>

      <p className="text-center text-lg font-medium text-gray-800">{t(question.promptKey)}</p>

      <div className="grid w-full grid-cols-1 gap-2">
        {question.optionKeys.map((key, index) => (
          <button
            key={index}
            type="button"
            onClick={() => submit(String(index))}
            className="rounded-xl border-2 border-game-200 bg-game-50 px-4 py-3 text-left text-lg text-game-ink transition-all hover:scale-[1.02] hover:border-game-solid active:scale-95"
          >
            {t(key)}
          </button>
        ))}
      </div>
    </div>
  );
}

/** The rules picture: the empty stack and its `top()`. */
export function GrenzfaelleRulesExample() {
  return (
    <div className="flex flex-col items-center gap-2">
      <CodeBlock
        lines={["Stack<String> stapel = new Stack<String>();"]}
        className="max-w-xs"
      >
        <p className="border-t border-gray-100 px-4 py-2 font-mono text-sm text-gray-800">
          <CodeLine text="IO.println(stapel.top());" />
        </p>
      </CodeBlock>
      <div className="flex items-center gap-3 text-gray-500">
        <span>&rarr;</span>
        <span className="rounded-lg border-2 border-gray-200 px-3 py-1 font-mono text-lg text-gray-700">
          null
        </span>
      </div>
    </div>
  );
}
