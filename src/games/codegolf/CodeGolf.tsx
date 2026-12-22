import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import GameButton from "../../components/GameButton";
import { StageActionBar } from "../../components/StageShell";
import type { StageProps } from "../../lib/game-registry";
import {
  MAX_CODE,
  clean,
  holeOf,
  size,
  type CodeGolfRound,
  type GolfTest,
} from "../../../shared/games/codegolf";
import { CodeLine } from "../java/components/CodeBlock";
import type { Verdict } from "./judge";
import { runTests } from "./run";

// Loaded with the first hole rather than with the site.
const CodeEditor = lazy(() => import("./CodeEditor"));

const key = "games.codegolf.";
const control =
  "rounded-lg border-2 border-gray-200 bg-white px-3 py-1.5 text-sm font-semibold text-gray-700 hover:border-game-300 hover:bg-game-50 disabled:opacity-40 disabled:hover:bg-white disabled:hover:border-gray-200 transition-colors";

/** Runs programs one at a time; a new run, or leaving, drops the last one. */
function useJudge() {
  const [running, setRunning] = useState(false);
  const current = useRef<AbortController | null>(null);
  useEffect(() => () => current.current?.abort(), []);
  async function run(code: string, tests: GolfTest[]): Promise<Verdict> {
    current.current?.abort();
    const abort = new AbortController();
    current.current = abort;
    setRunning(true);
    const verdict = await runTests(code, tests, abort.signal);
    setRunning(false);
    return verdict;
  }
  return { running, run };
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl border-2 border-gray-200 bg-white px-3 py-1.5 text-center">
      <div className="text-xl font-bold tabular-nums text-game-ink">{value}</div>
      <div className="text-xs text-gray-500">{label}</div>
    </div>
  );
}

function Output({ label, text, bad }: { label: string; text: string; bad?: boolean }) {
  return (
    <div className="min-w-0 flex-1">
      <div className="text-xs text-gray-500">{label}</div>
      <pre
        className={
          "max-h-40 overflow-auto rounded-lg px-2 py-1 font-mono text-xs " +
          (bad ? "bg-rose-50 text-rose-800" : "bg-slate-50 text-slate-800")
        }
      >
        {text || "–"}
      </pre>
    </div>
  );
}

/** The tests, each with its input and output, and how the last run did on it. */
function Tests({ tests, verdict }: { tests: GolfTest[]; verdict: Verdict | null }) {
  const { t } = useTranslation();
  return (
    <ul className="space-y-1.5">
      {tests.map((test, i) => {
        const result = verdict?.results[i];
        const failed = result && !result.passed;
        const problem = result?.stopped ? t(key + "stopped") : result?.exception;
        return (
          // A failed test opens by itself; the key makes a new result a new one.
          <li key={i + String(result?.passed)}>
            <details
              open={failed || undefined}
              className={
                "rounded-xl border-2 bg-white px-3 py-1.5 " +
                (failed ? "border-rose-300" : result ? "border-green-300" : "border-gray-200")
              }
            >
              <summary className="cursor-pointer text-sm text-gray-700">
                <span className="font-semibold">{t(key + "test", { n: i + 1 })}</span>{" "}
                <code className="font-mono text-xs">args = {JSON.stringify(test.args)}</code>
                {result && (
                  <span
                    className={
                      "ml-2 font-semibold " + (failed ? "text-rose-700" : "text-green-700")
                    }
                  >
                    {failed ? "✗ " + t(key + "failed") : "✓ " + t(key + "passed")}
                  </span>
                )}
              </summary>
              <div className="mt-1.5 flex gap-2">
                <Output label={t(key + "expected")} text={test.expected} />
                {failed && <Output label={t(key + "actual")} text={result.output} bad />}
              </div>
              {problem && <p className="mt-1 text-sm text-rose-700">{problem}</p>}
            </details>
          </li>
        );
      })}
    </ul>
  );
}

/** Why a program did not run at all, or null when it did. */
function useProblem() {
  const { t } = useTranslation();
  return (verdict: Verdict | null): string | null => {
    if (!verdict) return null;
    if (verdict.timeout) return t(key + "timeout");
    if (verdict.rule) return t(key + "rule." + verdict.rule);
    if (!verdict.compileError) return null;
    const { line, column, message } = verdict.compileError;
    return line ? t(key + "compileError", { line, column, message }) : message;
  };
}

export function CodeGolf({ data, playerId, sendAction }: StageProps) {
  const { t } = useTranslation();
  const round = data.extra as unknown as CodeGolfRound;
  const hole = holeOf(round);
  const best = round.best[playerId];
  const [code, setCode] = useState(best ?? hole.start);
  // The verdict stands for the text it was reached on, and goes with it.
  const [judged, setJudged] = useState<{ code: string; verdict: Verdict } | null>(null);
  const { running, run } = useJudge();
  const problemOf = useProblem();

  const length = size(code);
  const bar = size(best ?? hole.start);
  const verdict = judged?.code === code ? judged.verdict : null;
  const problem = problemOf(verdict);

  async function test() {
    if (running) return;
    const result = await run(code, hole.tests);
    setJudged({ code, verdict: result });
    // The server turns down what is not shorter than the last one.
    if (result.passed && length < bar) sendAction({ action: "codegolf", code: clean(code) });
  }

  const saved = best !== undefined && clean(code) === best;
  const status = running
    ? t(key + "running")
    : problem
      ? problem
      : verdict && !verdict.passed
        ? t(key + "testsFailed")
        : saved
          ? t(key + (length < round.par ? "savedUnder" : length === round.par ? "savedPar" : "saved"), {
              n: length,
              over: length - round.par,
            })
          : verdict && length >= bar
            ? t(key + "notShorter", { n: bar })
            : t(key + "hint");
  const bad = !running && verdict !== null && !verdict.passed;

  return (
    <div className="mx-auto w-full max-w-2xl space-y-3">
      <p className="text-center font-medium text-gray-700">{t(key + `holes.${hole.id}.summary`)}</p>
      <div className="grid grid-cols-4 gap-2">
        <Stat label={t(key + "start")} value={size(hole.start)} />
        <Stat label={t(key + "par")} value={round.par} />
        <Stat label={t(key + "best")} value={best ? size(best) : "–"} />
        <Stat label={t(key + "record")} value={round.record ?? "–"} />
      </div>

      <div className="space-y-2 rounded-xl border-2 border-gray-200 bg-white p-3">
        <div className="flex items-center justify-between text-sm">
          <span id="codegolf-label" className="font-semibold text-gray-700">
            {t(key + "program")}
          </span>
          <span className="font-bold tabular-nums text-game-ink">
            {t(key + "characters", { count: length })}
          </span>
        </div>
        <Suspense fallback={<div className="h-64 rounded-lg border-2 border-gray-200" />}>
          <CodeEditor
            value={code}
            onChange={setCode}
            onSubmit={() => void test()}
            labelledBy="codegolf-label"
            maxLength={MAX_CODE}
          />
        </Suspense>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            className={control}
            disabled={code === hole.start}
            onClick={() => setCode(hole.start)}
          >
            {t(key + "loadStart")}
          </button>
          {best !== undefined && (
            <button type="button" className={control} disabled={saved} onClick={() => setCode(best)}>
              {t(key + "loadBest", { n: size(best) })}
            </button>
          )}
        </div>
      </div>

      <p
        role="status"
        className={"text-center font-semibold " + (bad ? "text-rose-700" : "text-gray-600")}
      >
        {status}
      </p>
      <Tests tests={hole.tests} verdict={verdict} />
      <p className="text-center text-xs text-gray-500">{t(key + "compilerNote")}</p>

      <StageActionBar>
        <GameButton disabled={running} onClick={() => void test()}>
          {running ? t(key + "running") : t(key + "submit")}
        </GameButton>
      </StageActionBar>
    </div>
  );
}

/** One program on the scorecard, with a button that runs the tests on it again. */
function Program({ code, tests }: { code: string; tests: GolfTest[] }) {
  const { t } = useTranslation();
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const { running, run } = useJudge();
  const problem = useProblem()(verdict);
  return (
    <div className="space-y-2">
      <pre className="whitespace-pre-wrap break-all rounded-xl border-2 border-slate-200 bg-slate-50 px-3 py-2 text-left font-mono text-sm text-slate-800">
        {code.split("\n").map((line, i) => (
          <div key={i} className="min-h-5">
            <CodeLine text={line} />
          </div>
        ))}
      </pre>
      <button
        type="button"
        className={control}
        disabled={running}
        onClick={() => void run(code, tests).then(setVerdict)}
      >
        {running ? t(key + "running") : t(key + "check")}
      </button>
      {problem && (
        <p role="status" className="font-semibold text-rose-700">
          {problem}
        </p>
      )}
      {verdict && !problem && <Tests tests={tests} verdict={verdict} />}
    </div>
  );
}

/** After the round: everybody's length, shortest first, and the chosen program. */
export function Summary({
  data,
  players,
  playerId,
}: Pick<StageProps, "data" | "players"> & { playerId?: string }) {
  const { t } = useTranslation();
  const round = data.extra as unknown as CodeGolfRound;
  const hole = holeOf(round);
  const rows = [
    ...Object.entries(round.best).map(([id, code]) => ({
      id: "player-" + id,
      name:
        id === playerId ? t(key + "you") : (players?.find((player) => player.id === id)?.name ?? "?"),
      code,
    })),
    { id: "start", name: t(key + "startProgram"), code: hole.start },
  ].sort((a, b) => size(a.code) - size(b.code));
  const [selected, setSelected] = useState(
    playerId && round.best[playerId] ? "player-" + playerId : rows[0].id,
  );
  const shown = rows.find((row) => row.id === selected) ?? rows[0];
  return (
    <div className="mx-auto w-full max-w-2xl space-y-3">
      <ul className="space-y-1" aria-label={t(key + "scorecard")}>
        {rows.map((row) => (
          <li key={row.id}>
            <button
              type="button"
              aria-pressed={shown.id === row.id}
              onClick={() => setSelected(row.id)}
              className={
                "flex w-full items-center gap-3 rounded-lg border-2 px-3 py-1.5 text-left transition-colors " +
                (shown.id === row.id
                  ? "border-game-solid bg-game-50"
                  : "border-gray-200 bg-white hover:border-game-300")
              }
            >
              <span
                className={
                  "min-w-0 flex-1 truncate text-gray-700 " +
                  (row.id.startsWith("player-") ? "font-medium" : "italic")
                }
              >
                {row.name}
              </span>
              <span className="font-bold tabular-nums text-game-ink">
                {t(key + "characters", { count: size(row.code) })}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <Program key={shown.id + data.startTime} code={shown.code} tests={hole.tests} />
    </div>
  );
}

export function RoundSummary({ data, players, playerId }: StageProps) {
  return <Summary data={data} players={players} playerId={playerId} />;
}
