import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { AblaufQuestion } from "../../../../shared/games/datenstrukturen";
import type { StageProps } from "../../../lib/game-registry";
import GameButton from "../../../components/GameButton";
import { StageActionBar } from "../../../components/StageShell";
import CodeBlock from "../components/CodeBlock";
import Structure from "../components/Structure";

/**
 * Ablauf — "Erst einmal ausprobieren": a listing of operations on a Stack,
 * Queue or List, and the player writes down what it prints. While answering,
 * only the listing is on screen; the reveal (`revealed`) puts the structure
 * after the last operation next to the outputs, so the answer is shown where
 * it was given.
 */
export default function AblaufStage({ question, revealed, submit }: StageProps<AblaufQuestion>) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState<{ questionId: number; value: string } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, [question?.id]);

  if (!question) return null;

  // Tagging the draft with its question keeps an answer from leaking into the next one.
  const value = draft?.questionId === question.id ? draft.value : "";
  const multiline = question.expected.length > 1;

  const send = () => {
    if (!value.trim()) return;
    submit(value.trim());
  };

  const lastStep = question.steps[question.steps.length - 1];

  return (
    <div
      key={question.id}
      className="animate-question-in flex w-full max-w-xl flex-col items-center gap-4"
    >
      <CodeBlock lines={question.code} />

      {revealed && lastStep ? (
        <div className="flex flex-col items-center gap-3">
          <Structure
            kind={question.kind}
            elements={lastStep.elements}
            current={lastStep.current}
          />
          <p className="text-center text-sm text-gray-500">
            {t("games.datenstrukturen.ablaufOutput")}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {question.steps
              .filter((step) => step.out !== undefined)
              .map((step, index) => (
                <span
                  key={index}
                  className="rounded-lg border-2 border-emerald-500 bg-emerald-50 px-3 py-1 font-mono text-lg text-emerald-700"
                >
                  {step.out}
                </span>
              ))}
          </div>
        </div>
      ) : (
        <>
          <p className="text-center text-gray-500">{t("games.datenstrukturen.askOutput")}</p>

          <input
            ref={inputRef}
            type="text"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            value={value}
            onChange={(event) => setDraft({ questionId: question.id, value: event.target.value })}
            onKeyDown={(event) => event.key === "Enter" && send()}
            placeholder={t(multiline ? "games.datenstrukturen.answerSeveral" : "games.datenstrukturen.answerOne")}
            className="w-full rounded-xl border-2 border-gray-200 px-4 py-3 text-center font-mono text-xl focus:border-game-solid focus:outline-none"
          />

          {multiline && (
            <p className="text-center text-xs text-gray-400">
              {t("games.datenstrukturen.answerHint", { count: question.expected.length })}
            </p>
          )}

          <StageActionBar>
            <GameButton onClick={send} disabled={!value.trim()}>
              {t("game.submit")}
            </GameButton>
          </StageActionBar>
        </>
      )}
    </div>
  );
}

/** The rules picture: the chapter's own example, one listing and its output. */
export function AblaufRulesExample() {
  return (
    <div className="flex flex-col items-center gap-2">
      <CodeBlock
        lines={[
          "void main() {",
          '    Queue<String> schlange = new Queue<String>();',
          '    schlange.enqueue("Anna");',
          '    schlange.enqueue("Ben");',
          "    IO.println(schlange.front());",
          "}",
        ]}
        className="max-w-xs"
      />
      <div className="flex items-center gap-3 text-gray-500">
        <span>&rarr;</span>
        <span className="rounded-lg border-2 border-gray-200 px-3 py-1 font-mono text-lg text-gray-700">
          Anna
        </span>
      </div>
    </div>
  );
}
