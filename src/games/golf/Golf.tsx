import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import GameButton from "../../components/GameButton";
import { StageActionBar } from "../../components/StageShell";
import type { StageProps } from "../../lib/game-registry";
import {
  commands,
  limit,
  opKey,
  parse,
  repeated,
  solved,
  term,
  trace,
  parHidden,
  uniqueBonus,
  type GolfRound,
} from "../../../shared/games/golf";
import Board from "./Board";
import Legend from "./Legend";
import { useOpLabel } from "./labels";

const key = "games.golf.";
const control =
  "rounded-lg border-2 border-gray-200 bg-white px-3 py-1.5 text-sm font-semibold text-gray-700 hover:border-game-300 hover:bg-game-50 disabled:opacity-40 disabled:hover:bg-white disabled:hover:border-gray-200 transition-colors";
const arrows: Record<string, string> = {
  UP: "↑",
  DOWN: "↓",
  LEFT: "←",
  RIGHT: "→",
};
const arrowKeys: Record<string, string> = {
  ArrowUp: "UP",
  ArrowDown: "DOWN",
  ArrowLeft: "LEFT",
  ArrowRight: "RIGHT",
};

const strokesOf = (program?: string) =>
  program ? program.split(" ").length : undefined;

/** "Par", "Bogey (+1)", … for a finished program. */
function useTerm() {
  const { t } = useTranslation();
  return (strokes: number, par: number) => {
    const { name, over } = term(strokes, par);
    return t(key + "terms." + name, { over });
  };
}

function Stat({
  label,
  value,
  strong,
}: {
  label: string;
  value: string | number;
  strong?: boolean;
}) {
  return (
    <div className="rounded-xl border-2 border-gray-200 bg-white px-3 py-1.5 text-center">
      <div
        className={
          "text-xl font-bold tabular-nums " +
          (strong ? "text-game-ink" : "text-gray-700")
        }
      >
        {value}
      </div>
      <div className="text-xs text-gray-500">{label}</div>
    </div>
  );
}

/** The commands as buttons: the name, and in small what it does. */
function Pad({
  g,
  add,
  disabled,
}: {
  g: GolfRound;
  add: (op: string) => void;
  disabled: boolean;
}) {
  const { t } = useTranslation();
  const label = useOpLabel();
  if (g.kind === "knight") return null;
  const ops = commands[g.kind];
  return (
    <div
      className={
        "grid gap-1.5 " +
        (ops.length > 6
          ? "grid-cols-4"
          : ops.length > 4
            ? "grid-cols-3"
            : "grid-cols-4")
      }
    >
      {ops.map((op) => (
        <button
          key={op}
          type="button"
          disabled={disabled}
          onClick={() => add(op)}
          className="flex flex-col items-center rounded-xl border-2 border-game-200 bg-game-50 px-1 py-1.5 hover:bg-game-100 hover:border-game-300 active:scale-95 disabled:opacity-40 transition"
        >
          <span className="font-mono font-bold text-game-ink">
            {g.kind === "putt" && <span aria-hidden="true">{arrows[op]} </span>}
            {label(g.kind, op)}
          </span>
          <span className="text-[11px] leading-tight text-gray-600">
            {t(key + "short." + g.kind + "." + opKey(op))}
          </span>
        </button>
      ))}
    </div>
  );
}

function Editor({
  g,
  initial,
  submit,
  review = false,
  hidePar = false,
}: {
  g: GolfRound;
  initial: string;
  submit?: (code: string) => void;
  review?: boolean;
  /** Say nothing about par: not its value, not how far over it a program is. */
  hidePar?: boolean;
}) {
  const { t } = useTranslation();
  const termOf = useTerm();
  const label = useOpLabel();
  /** A program as it is shown: every command with its label. */
  const show = (list: string[]) =>
    list.map((op) => label(g.kind, op)).join(" ");
  const [code, setCode] = useState(() => show(parse(initial)));
  const [index, setIndex] = useState<number | null>(review ? 0 : null);
  const [playing, setPlaying] = useState(false);
  const ops = parse(code);
  const states = trace(g, ops);
  const last = states.length - 1;
  const cursor = index ?? last;
  const valid = last === ops.length && last <= limit;
  /** The stroke that brought back an earlier state, counted from 1, or 0. */
  const wasted = repeated(states);
  const success = valid && !wasted && solved(g, states[last]);
  const saved = !!initial && initial === ops.join(" ");
  const longer = !!initial && ops.length > initial.split(" ").length;
  const canAdd =
    !review && index === null && valid && !wasted && !success && last < limit;

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => {
      if (cursor >= last) {
        setPlaying(false);
        setIndex(review ? last : null);
      } else setIndex(cursor + 1);
    }, 500);
    return () => clearTimeout(timer);
  }, [playing, cursor, last, review]);

  function edit(value: string) {
    setPlaying(false);
    setIndex(null);
    setCode(value);
  }
  function add(op: string) {
    edit(show([...ops, op]));
  }

  // Arrow keys putt, as long as nobody is typing.
  useEffect(() => {
    if (g.kind !== "putt" || review) return;
    const onKey = (e: KeyboardEvent) => {
      const op = arrowKeys[e.key];
      const target = e.target as HTMLElement | null;
      if (!op || !canAdd || target?.closest("input, textarea, select")) return;
      e.preventDefault();
      add(op);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const strokes = {
    n: ops.length,
    term: hidePar ? "" : termOf(ops.length, g.par),
  };
  const status =
    ops.length > limit
      ? t(key + "status.limit", { limit })
      : !valid
        ? t(key + "status.error", { n: last + 1, op: label(g.kind, ops[last]) })
        : wasted
          ? t(key + "status.wasted", {
              n: wasted,
              op: label(g.kind, ops[wasted - 1]),
            })
          : saved
            ? t(
                key +
                  (hidePar
                    ? "status.savedHidden"
                    : ops.length <= g.par
                      ? "status.perfect"
                      : "status.saved"),
                strokes,
              )
            : success
              ? t(
                  key +
                    (longer
                      ? "status.longer"
                      : hidePar
                        ? "status.successHidden"
                        : "status.success"),
                  strokes,
                )
              : ops.length
                ? t(key + "status.counting", { count: ops.length })
                : hidePar
                  ? t(key + "status.startHidden")
                  : t(key + "status.start", { par: g.par });
  const tone =
    !valid || wasted || ops.length > limit
      ? "text-rose-600"
      : success
        ? "text-game-ink"
        : "text-gray-600";

  return (
    <div className="w-full space-y-3">
      <Board g={g} state={states[cursor]} move={canAdd ? add : undefined} />

      {!review && <Pad g={g} add={add} disabled={!canAdd} />}

      <div className="rounded-xl border-2 border-gray-200 bg-white p-3 space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold text-gray-700">
            {t(key + "program")}
          </span>
          <span className="font-bold tabular-nums text-game-ink">
            {t(key + "strokes", { count: ops.length })}
          </span>
        </div>
        {!review && (
          <input
            value={code}
            aria-label={t(key + "program")}
            placeholder={t(key + "placeholder." + g.kind)}
            maxLength={300}
            spellCheck={false}
            autoCapitalize="characters"
            autoComplete="off"
            className="w-full font-mono rounded-lg border-2 border-gray-200 px-3 py-2 focus:border-game-400 focus:outline-none"
            onChange={(e) => edit(e.target.value)}
          />
        )}
        {ops.length > 0 && (
          <ol
            className="flex flex-wrap gap-1 font-mono text-sm"
            aria-label={t(key + "strokesList")}
          >
            {ops.map((op, i) => {
              const bad = i >= last;
              const repeats = i === wasted - 1;
              const current = index !== null && i === cursor - 1;
              return (
                <li key={i}>
                  <button
                    type="button"
                    disabled={bad}
                    onClick={() => {
                      setPlaying(false);
                      setIndex(i + 1);
                    }}
                    className={
                      "rounded-md px-1.5 py-0.5 border " +
                      (bad
                        ? "border-rose-300 bg-rose-50 text-rose-700 line-through"
                        : repeats && !current
                          ? "border-rose-400 bg-rose-50 text-rose-700"
                          : current
                            ? "border-game-solid bg-game-solid text-white"
                            : index !== null && i >= cursor
                              ? "border-gray-200 bg-white text-gray-400"
                              : "border-game-200 bg-game-50 text-game-ink")
                    }
                  >
                    <span className="text-[10px] opacity-60 mr-0.5">
                      {i + 1}
                    </span>
                    {label(g.kind, op)}
                  </button>
                </li>
              );
            })}
          </ol>
        )}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            className={control}
            disabled={!last}
            onClick={() => {
              if (!playing && cursor === last) setIndex(0);
              setPlaying(!playing);
            }}
          >
            {playing ? "⏸ " + t(key + "pause") : "▶ " + t(key + "run")}
          </button>
          <button
            type="button"
            className={control}
            disabled={!last}
            onClick={() => {
              setPlaying(false);
              setIndex(cursor >= last ? 0 : cursor + 1);
            }}
          >
            {t(key + "step")}{" "}
            <span className="tabular-nums">
              {cursor}/{last}
            </span>
          </button>
          {index !== null && !review && (
            <button
              type="button"
              className={control}
              onClick={() => {
                setPlaying(false);
                setIndex(null);
              }}
            >
              {t(key + "end")}
            </button>
          )}
          {!review && (
            <>
              <span className="flex-1" />
              <button
                type="button"
                className={control}
                disabled={!ops.length}
                onClick={() => edit(show(ops.slice(0, -1)))}
              >
                ↶ {t(key + "undo")}
              </button>
              <button
                type="button"
                className={control}
                disabled={!ops.length}
                onClick={() => edit("")}
              >
                {t(key + "clear")}
              </button>
            </>
          )}
        </div>
      </div>

      {!review && (
        <>
          <p role="status" className={"text-center font-semibold " + tone}>
            {status}
          </p>
          {initial && !saved && (
            <p className="text-center text-sm">
              <button
                type="button"
                className="text-game-ink underline"
                onClick={() => edit(show(parse(initial)))}
              >
                {t(key + "restore", { n: initial.split(" ").length })}
              </button>
            </p>
          )}
          <details className="rounded-xl border-2 border-gray-200 bg-white px-3 py-2 [&[open]>summary]:mb-2">
            <summary className="cursor-pointer text-sm font-semibold text-gray-700">
              {t(key + "howTo")}
            </summary>
            <div className="flex justify-center">
              <Legend kind={g.kind} />
            </div>
          </details>
          <StageActionBar>
            <GameButton
              disabled={!success || saved || longer}
              onClick={() => submit?.(code)}
            >
              {saved ? "✓ " + t(key + "submitted") : t(key + "submit")}
            </GameButton>
          </StageActionBar>
        </>
      )}
    </div>
  );
}

/**
 * Whether the submitted program is the player's own so far. Worth showing
 * while there is still time to act on it: an equally short program that
 * nobody else has wins the bonus back.
 */
function Uniqueness({ unique, bonus }: { unique: boolean; bonus: number }) {
  const { t } = useTranslation();
  return (
    <p
      className={
        "rounded-xl border-2 px-3 py-2 text-center text-sm font-medium " +
        (unique
          ? "border-amber-300 bg-amber-50 text-amber-800"
          : "border-gray-200 bg-white text-gray-600")
      }
    >
      {t(key + (unique ? "uniqueYes" : "uniqueNo"), { bonus })}
    </p>
  );
}

export function Golf({ data, playerId, sendAction }: StageProps) {
  const g = data.extra as unknown as GolfRound;
  const { t } = useTranslation();
  const best = strokesOf(g.best[playerId]);
  const bonus = uniqueBonus(data.settings);
  const hidden = parHidden(data);
  return (
    <div className="w-full max-w-xl mx-auto space-y-3">
      <div className="grid grid-cols-3 gap-2">
        <Stat
          label={t(key + (hidden ? "parHidden" : "parLabel"))}
          value={hidden ? "?" : g.par}
          strong
        />
        <Stat label={t(key + "best")} value={best ?? "–"} />
        <Stat label={t(key + "record")} value={g.record ?? "–"} />
      </div>
      <Editor
        key={data.stageId + data.startTime}
        g={g}
        initial={g.best[playerId] ?? ""}
        submit={(code) => sendAction({ action: "golf", code })}
        hidePar={hidden}
      />
      {best !== undefined && bonus > 0 && (
        <Uniqueness
          unique={
            // A player's device is told; the host's (in a rehearsal) counts.
            g.unique ??
            Object.values(g.best).filter((x) => x === g.best[playerId])
              .length === 1
          }
          bonus={bonus}
        />
      )}
      <p className="text-center text-xs text-gray-500">
        {hidden && t(key + "scoreHidden") + " "}
        {t(key + "score", { base: 100 - bonus })}{" "}
        {bonus > 0 ? t(key + "bonus", { bonus }) : ""}
      </p>
    </div>
  );
}

/**
 * After the hole: the scorecard — the shortest program and everybody's best,
 * shortest first — and the selected one replayed on the board.
 */
export function Summary({
  data,
  players,
  playerId,
}: Pick<StageProps, "data" | "players"> & { playerId?: string }) {
  const g = data.extra as unknown as GolfRound;
  const { t } = useTranslation();
  const termOf = useTerm();
  const [selected, setSelected] = useState(
    playerId && g.best[playerId] ? playerId : "",
  );
  const entries = Object.entries(g.best).sort(
    (a, b) => a[1].split(" ").length - b[1].split(" ").length,
  );
  const bonus = uniqueBonus(data.settings);
  // A player's device only holds their own program, and with it the
  // server's word on whether it is unique; the host's holds everybody's.
  const uniqueOf = (id: string) =>
    id === playerId && g.unique !== undefined
      ? g.unique
      : Object.values(g.best).filter((x) => x === g.best[id]).length === 1;
  const nameOf = (id: string) =>
    id === playerId
      ? t(key + "you")
      : (players?.find((p) => p.id === id)?.name ?? "?");
  const rows: [string, string, number][] = [
    ...(g.solution
      ? [["", t(key + "optimal"), g.par] as [string, string, number]]
      : []),
    ...entries.map(
      ([id, code]) =>
        [id, nameOf(id), code.split(" ").length] as [string, string, number],
    ),
  ];
  return (
    <div className="w-full max-w-xl mx-auto space-y-3">
      <ul className="space-y-1" aria-label={t(key + "scorecard")}>
        {rows.map(([id, name, strokes]) => (
          <li key={id || "optimal"}>
            <button
              type="button"
              aria-pressed={selected === id}
              onClick={() => setSelected(id)}
              className={
                "flex w-full items-center gap-3 rounded-lg border-2 px-3 py-1.5 text-left transition-colors " +
                (selected === id
                  ? "border-game-solid bg-game-50"
                  : "border-gray-200 bg-white hover:border-game-300")
              }
            >
              <span className="min-w-0 flex-1 truncate font-medium text-gray-700">
                {id === "" && <span aria-hidden="true">⛳ </span>}
                {name}
              </span>
              {id !== "" && bonus > 0 && uniqueOf(id) && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                  ★ {t(key + "unique", { bonus })}
                </span>
              )}
              <span className="text-xs font-semibold text-gray-500">
                {termOf(strokes, g.par)}
              </span>
              <span className="w-8 text-right font-bold tabular-nums text-game-ink">
                {strokes}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <Editor
        key={selected + data.startTime}
        g={g}
        initial={(selected ? g.best[selected] : g.solution) ?? ""}
        review
      />
    </div>
  );
}

export function RoundSummary(props: StageProps) {
  return (
    <Summary
      data={props.data}
      players={props.players}
      playerId={props.playerId}
    />
  );
}
