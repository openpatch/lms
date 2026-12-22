import type { CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import {
  byte,
  jumps,
  squares,
  type GolfRound,
} from "../../../shared/games/golf";
import "./board.css";
import { paint } from "./paint";
import { signed } from "./labels";

const key = "games.golf.";
function tiles(rows: string[]) {
  // Keep the same keyed node across lanes so CSS can interpolate the move,
  // even when a player undoes a step halfway through an animation.
  return rows
    .flatMap((row, y) => [...row].map((letter, x) => ({ letter, x, y })))
    .sort((a, b) => a.letter.localeCompare(b.letter))
    .map(({ letter, x, y }) => (
      <span
        key={letter}
        aria-hidden="true"
        className="golf-tile"
        style={
          { "--x": x, "--y": y, "--paint": paint(letter) } as CSSProperties
        }
      >
        {letter}
      </span>
    ));
}

export function Flag({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M3 1h1.5v14H3zM5 2h9l-3 3 3 3H5z" />
    </svg>
  );
}

function Cargo({ state, count }: { state: string; count: number }) {
  const { t } = useTranslation();
  const [queue, stack, left, right] = state.split("/");
  const rows = [queue, stack, left + right];
  return (
    <div className="golf-lanes">
      {["Queue", "Stack", t(key + "list")].map((label, i) => (
        <div key={label} className="golf-lane">
          <div className="golf-label">
            <span aria-hidden="true">{["⇤", "⇄", "↦"][i]}</span>
            {label}
            <span className="sr-only">
              {i === 2
                ? left.split("").join(" ") +
                  " " +
                  t(key + "cursor") +
                  " " +
                  right.split("").join(" ")
                : rows[i].split("").join(" ")}
            </span>
          </div>
          {Array.from({ length: count }, (_, n) => (
            <span className="golf-slot" key={n} />
          ))}
        </div>
      ))}
      {tiles(rows)}
      <div
        className="golf-cursor"
        aria-hidden="true"
        style={{ "--x": left.length } as CSSProperties}
      />
    </div>
  );
}

function Bits({ state }: { state: string }) {
  return (
    <div>
      <span className="sr-only">
        {state} = {byte(state)}
      </span>
      <div className="golf-byte" aria-hidden="true">
        {[...state].map((b, i) => (
          <div key={i}>
            <div className={"golf-bit" + (b === "1" ? " on" : "")}>{b}</div>
            <div className="golf-place">{2 ** (7 - i)}</div>
          </div>
        ))}
      </div>
      <div className="golf-decimal" aria-hidden="true">
        = {byte(state)}
      </div>
    </div>
  );
}

/**
 * A minigolf green. `hole` is where the hole is, also after the ball dropped
 * into it (the state then has an "O" there and no "H").
 */
export function Green({
  state,
  cols,
  hole,
  label,
}: {
  state: string;
  cols: number;
  hole: number;
  label?: string;
}) {
  const rows = Math.ceil(state.length / cols);
  const ball = [...state].findIndex((c) => c === "O" || c === "B" || c === "*");
  const sunk = ball === hole;
  return (
    <div
      className="golf-green"
      style={{ "--cols": cols, "--rows": rows } as CSSProperties}
      role="img"
      aria-label={label}
    >
      <div className="golf-field">
        {[...state].map((c, i) => (
          <div
            key={i}
            className={
              "golf-cell" +
              (c === "#" ? " wall" : c === "s" || c === "B" ? " sand" : "")
            }
          >
            {i === hole && (
              <>
                <span className="golf-hole" />
                {!sunk && <Flag className="golf-flag" />}
              </>
            )}
          </div>
        ))}
        {ball >= 0 && (
          <span
            className={"golf-ball" + (sunk ? " sunk" : "")}
            style={
              {
                "--x": ball % cols,
                "--y": Math.floor(ball / cols),
              } as CSSProperties
            }
          />
        )}
      </div>
    </div>
  );
}

function Putt({ g, state }: { g: GolfRound; state: string }) {
  const { t } = useTranslation();
  const size = Math.round(Math.sqrt(state.length));
  const hole = g.start.indexOf("H");
  const ball = [...state].findIndex((c) => c === "O" || c === "B");
  const where = (i: number) =>
    "ABCDEFG"[i % size] + (size - Math.floor(i / size));
  return (
    <div className="golf-board">
      <div className="golf-caption">
        <span aria-hidden="true">⛳</span>
        {t(key + "putt.caption")}
        {ball === hole && (
          <span className="golf-check">✓ {t(key + "sunk")}</span>
        )}
      </div>
      <Green
        state={state}
        cols={size}
        hole={hole}
        label={t(key + "putt.where", { ball: where(ball), hole: where(hole) })}
      />
    </div>
  );
}

function Knight({
  state,
  move,
  total,
}: {
  state: string;
  move?: (op: string) => void;
  total: number;
}) {
  const { t } = useTranslation();
  const [from, ...stars] = state.split(" ");
  const legal = jumps(from);
  const position = squares.indexOf(from);
  return (
    <div className="golf-board golf-chess">
      <div className="golf-stars">
        <span aria-hidden="true">★</span> {total - stars.length} / {total}
      </div>
      <div className="relative grid grid-cols-6 overflow-hidden rounded-xl">
        {squares.map((sq, i) => {
          const can = legal.includes(sq) && !!move;
          const star = stars.includes(sq);
          return (
            <button
              key={sq}
              type="button"
              disabled={!can}
              aria-label={
                sq +
                " " +
                (sq === from ? t(key + "piece") : star ? t(key + "star") : "")
              }
              className={
                "golf-square " +
                ((i + Math.floor(i / 6)) % 2 ? "dark-square" : "")
              }
              onClick={() => move?.(sq)}
            >
              {star ? <span className="golf-star">★</span> : can ? "•" : ""}
              <small>{sq}</small>
            </button>
          );
        })}
        <span
          className="golf-knight"
          aria-hidden="true"
          style={{
            left: ((position % 6) * 100) / 6 + "%",
            top: (Math.floor(position / 6) * 100) / 6 + "%",
          }}
        >
          ♞
        </span>
      </div>
    </div>
  );
}

export default function Board({
  g,
  state,
  move,
}: {
  g: GolfRound;
  state: string;
  move?: (op: string) => void;
}) {
  const { t } = useTranslation();
  if (g.kind === "knight")
    return <Knight state={state} move={move} total={g.par} />;
  if (g.kind === "putt") return <Putt g={g} state={state} />;
  return (
    <div className={"golf-board golf-" + g.kind}>
      {[state, g.goal].map((s, i) => (
        <section key={i} className={i ? "golf-target" : "golf-current"}>
          <div className="golf-caption">
            {i ? (
              <Flag className="w-3.5 h-3.5" />
            ) : (
              <span aria-hidden="true">▶</span>
            )}
            {t(key + (i ? "target" : "now"))}
            {i === 1 && state === g.goal && (
              <span className="golf-check">✓</span>
            )}
          </div>
          {g.kind === "cargo" ? (
            <Cargo state={s} count={g.start.split("/")[0].length} />
          ) : g.kind === "word" ? (
            <div className="golf-letters">
              <span className="sr-only">{s}</span>
              {tiles([s])}
            </div>
          ) : g.kind === "bits" ? (
            <Bits state={s} />
          ) : (
            <div className="golf-value" key={s}>
              {signed(s)}
            </div>
          )}
        </section>
      ))}
    </div>
  );
}
