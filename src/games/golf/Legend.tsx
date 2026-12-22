import type { CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { commands, opKey, step, type Kind } from "../../../shared/games/golf";
import { Green } from "./Board";
import { paint } from "./paint";
import { signed, useOpLabel } from "./labels";

const key = "games.golf.";

/** The state every command of a kind is shown on — one where all of them work. */
const examples: Record<Exclude<Kind, "knight" | "putt">, string> = {
  number: "6",
  word: "ABCD",
  bits: "00010110",
  // queue AB, stack C, list D|E
  cargo: "AB/C/D/E",
};

/** A state drawn small enough to sit in a line of text. */
function Mini({ kind, state }: { kind: Kind; state: string }) {
  if (kind === "number")
    return <span className="golf-mini-tile">{signed(state)}</span>;
  if (kind === "word" || kind === "bits")
    return (
      <span className="golf-mini">
        {[...state].map((c, i) => (
          <span
            key={i}
            className={
              "golf-mini-tile" + (kind === "bits" && c === "1" ? " on" : "")
            }
            style={
              kind === "word"
                ? ({ "--paint": paint(c) } as CSSProperties)
                : undefined
            }
          >
            {c}
          </span>
        ))}
      </span>
    );
  const [q, s, l, r] = state.split("/");
  const chips = (text: string) =>
    [...text].map((c) => (
      <span
        key={c}
        className="golf-mini-tile"
        style={{ "--paint": paint(c) } as CSSProperties}
      >
        {c}
      </span>
    ));
  return (
    <span className="golf-mini-lanes">
      <span>Q</span>
      <span className="golf-mini">{chips(q)}</span>
      <span>S</span>
      <span className="golf-mini">{chips(s)}</span>
      <span>L</span>
      <span className="golf-mini">
        {chips(l)}
        <span className="golf-mini-cursor" />
        {chips(r)}
      </span>
    </span>
  );
}

function Arrow() {
  return (
    <span aria-hidden="true" className="text-gray-400 font-bold px-1">
      →
    </span>
  );
}

function Row({
  op,
  text,
  children,
}: {
  op: string;
  text: string;
  children?: React.ReactNode;
}) {
  return (
    <li className="flex items-start gap-3 rounded-xl border-2 border-gray-200 bg-white px-3 py-2">
      <code className="shrink-0 min-w-14 rounded-lg bg-game-100 px-2 py-1 text-center font-mono font-bold text-game-ink">
        {op}
      </code>
      <div className="min-w-0 space-y-1">
        <p className="text-sm text-gray-700">{text}</p>
        {children && (
          <div className="flex flex-wrap items-center">{children}</div>
        )}
      </div>
    </li>
  );
}

/** A 5×5 corner of the board: the knight in the middle and its eight jumps. */
function KnightJumps() {
  return (
    <div
      className="grid grid-cols-5 w-32 overflow-hidden rounded-lg border-2 border-gray-200"
      aria-hidden="true"
    >
      {Array.from({ length: 25 }, (_, i) => {
        const dx = (i % 5) - 2;
        const dy = Math.floor(i / 5) - 2;
        const jump = Math.abs(dx * dy) === 2;
        return (
          <span
            key={i}
            className={
              "grid aspect-square place-items-center text-sm " +
              (jump
                ? "bg-game-100 text-game-ink font-bold"
                : (i + Math.floor(i / 5)) % 2
                  ? "bg-gray-200"
                  : "bg-[#fbf7f0]")
            }
          >
            {i === 12 ? "♞" : jump ? "•" : ""}
          </span>
        );
      })}
    </div>
  );
}

/**
 * What every command of a kind does, each on the same small example: the
 * picture before and after. On the rules screen, and folded away under the
 * board while playing.
 */
export default function Legend({ kind }: { kind: Kind }) {
  const { t } = useTranslation();
  const label = useOpLabel();
  if (kind === "knight")
    return (
      <div className="flex w-full max-w-md items-center gap-4 rounded-xl border-2 border-gray-200 bg-white p-3 text-left">
        <KnightJumps />
        <p className="text-sm text-gray-700">{t(key + "knight.legend")}</p>
      </div>
    );
  if (kind === "putt") {
    const shots: [string, string, string][] = [
      ["wall", "O..#.", "..O#."],
      ["sand", "O.s..", "..B.."],
      ["hole", "O.H..", "..*.."],
    ];
    return (
      <ul className="w-full max-w-md space-y-2 text-left">
        <Row op="↑ ↓ ← →" text={t(key + "putt.legend")} />
        {shots.map(([name, before, after]) => (
          <Row key={name} op="→" text={t(key + "putt." + name)}>
            <span className="golf-mini">
              <Green state={before} cols={5} hole={before.indexOf("H")} />
            </span>
            <Arrow />
            <span className="golf-mini">
              <Green
                state={after.replace("*", "O")}
                cols={5}
                hole={name === "hole" ? 2 : -1}
              />
            </span>
          </Row>
        ))}
      </ul>
    );
  }
  const before = examples[kind];
  const many = commands[kind].length > 4;
  return (
    // Two columns where there is room for them: on the rules screen, not in
    // the fold under the board.
    <div className={"@container w-full " + (many ? "max-w-2xl" : "max-w-md")}>
      <ul className={"grid gap-2 text-left " + (many ? "@xl:grid-cols-2" : "")}>
        {commands[kind].map((op) => (
          <Row
            key={op}
            op={label(kind, op)}
            text={t(key + "ops." + kind + "." + opKey(op))}
          >
            <Mini kind={kind} state={before} />
            <Arrow />
            <Mini kind={kind} state={step(kind, before, op)!} />
          </Row>
        ))}
      </ul>
    </div>
  );
}
