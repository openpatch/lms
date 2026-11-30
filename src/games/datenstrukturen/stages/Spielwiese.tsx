import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { liveTally } from "../../../../shared/framework";
import type {
  SpielwieseEvent,
  SpielwieseExtra,
} from "../../../../shared/games/datenstrukturen";
import type { StageProps } from "../../../lib/game-registry";
import { serverTime } from "../../../lib/server-time";
import CodeBlock from "../components/CodeBlock";
import Structure from "../components/Structure";

/** How long the verdict of a settled event stays on screen, structure shown. */
const FLASH_MS = 1400;

const OPTION =
  "rounded-xl border-2 border-gray-200 bg-white px-4 py-3 text-lg font-semibold tabular-nums " +
  "hover:border-game-400 hover:bg-game-50 transition-colors disabled:opacity-60";
const OPTION_RIGHT = "border-emerald-500 bg-emerald-100 text-emerald-800";
const OPTION_WRONG = "border-rose-500 bg-rose-100 text-rose-700";
const OPTION_TRUTH = "border-emerald-500 bg-emerald-50 text-emerald-700";

/** The verdict flash of the last settled event: what was picked, what was right. */
interface Flash {
  ok: boolean;
  key: number;
  pick: number;
  truth: string;
  elements: string[];
}

/**
 * Spielwiese — the live one, the chapter's interactive Stapel/Schlange widget
 * as a race: a short operations sequence on a Stapel or a Schlange, and the
 * question "what does top()/front() give now?". One tap settles the event;
 * the verdict flash shows the structure afterwards, with the element that
 * comes out next marked.
 *
 * The events came with the round, so every device runs the same list; what a
 * device does not have is the answer key and the final structure — it reports
 * its pick and the server settles the event.
 */
export default function SpielwieseStage({ data, sendAction, playerId }: StageProps) {
  const { t } = useTranslation();
  const extra = data.extra as unknown as SpielwieseExtra;
  const { events } = extra;
  const tally = liveTally(data, playerId);
  /** The next event the server will accept from this player. */
  const index = tally.hits + tally.misses;

  /** The event on screen — lags `index` by one flash after a verdict. */
  const [shown, setShown] = useState(0);
  const shownRef = useRef(0);
  /** When the event on screen became current on this device. */
  const [startedAt, setStartedAt] = useState(() => serverTime());
  /** Whether the event on screen was already sent — taps after that do nothing. */
  const [sent, setSent] = useState(false);
  const [flash, setFlash] = useState<Flash | null>(null);

  // A verdict arrived: flash the event with the pick lit up, then move on.
  // A jump (rejoin mid-round) syncs without flashing.
  useEffect(() => {
    if (index === shownRef.current) return;
    const mine = extra.settled?.[playerId] ?? [];
    const entry = index >= 1 ? mine[index - 1] : undefined;
    if (entry && index === shownRef.current + 1) {
      setFlash({
        ok: entry.correct,
        key: index,
        pick: entry.pick,
        truth: entry.truth,
        elements: entry.elements,
      });
      const timer = setTimeout(() => {
        setFlash(null);
        shownRef.current = index;
        setShown(index);
        setSent(false);
        setStartedAt(serverTime());
      }, FLASH_MS);
      return () => clearTimeout(timer);
    }
    shownRef.current = index;
    setShown(index);
    setSent(false);
    setStartedAt(serverTime());
  }, [index, extra, playerId]);

  const event: SpielwieseEvent | undefined = events[shown];

  if (!event) {
    return (
      <div className="flex flex-col items-center gap-4">
        <p className="text-gray-500">{t("games.datenstrukturen.allDone")}</p>
      </div>
    );
  }

  const answer = (pickIndex: number) => {
    if (sent) return;
    const ms = Math.round(serverTime() - startedAt);
    setSent(true);
    sendAction({ action: "hits", events: [{ id: event.id, pick: pickIndex, ms }] });
  };

  /** How an option renders while the verdict flash is up. */
  const optionClass = (optionIndex: number, value: string): string => {
    if (!flash) return "";
    const picked = flash.pick === optionIndex;
    if (picked) return flash.ok ? OPTION_RIGHT : OPTION_WRONG;
    // Not picked, but the right one — light it up so the mistake is visible.
    return flash.truth === value ? OPTION_TRUTH : "";
  };

  return (
    <div className="flex w-full max-w-2xl flex-col items-center gap-4">
      <div className="flex w-full items-center justify-between">
        <span className="text-sm font-medium text-gray-500 tabular-nums">
          {t("games.datenstrukturen.progress", { index: shown + 1, total: events.length })}
        </span>
        <span className="text-sm font-semibold text-gray-600 tabular-nums">
          {t("games.datenstrukturen.hits", { count: tally.hits })}
        </span>
      </div>

      <div key={event.id} className="animate-question-in flex w-full flex-col items-center gap-4">
        <CodeBlock lines={event.code} className="w-full max-w-md" />

        <p className="text-center text-lg font-medium text-gray-800">
          {t(`games.datenstrukturen.spielwiese.ask.${event.ask}`, {
            variable: event.kind,
          })}
        </p>

        <div className="grid w-full max-w-md grid-cols-3 gap-2">
          {event.options.map((option, optionIndex) => (
            <button
              key={optionIndex}
              type="button"
              disabled={sent}
              onClick={() => answer(optionIndex)}
              className={`${OPTION} ${flash ? optionClass(optionIndex, option) : ""}`}
            >
              {option}
            </button>
          ))}
        </div>

        {flash && (
          <div className="flex flex-col items-center gap-2">
            <span
              key={flash.key}
              className={`text-sm font-semibold ${flash.ok ? "text-emerald-600" : "text-rose-500"}`}
            >
              {flash.ok
                ? t("games.datenstrukturen.flashRight", { truth: flash.truth })
                : t("games.datenstrukturen.flashWrong", { truth: flash.truth })}
            </span>
            <Structure kind={event.kind} elements={flash.elements} highlight={0} />
          </div>
        )}
      </div>
    </div>
  );
}

/** The rules picture: a short sequence on a Stapel and the question about it. */
export function SpielwieseRulesExample() {
  const { t } = useTranslation();
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-2">
      <CodeBlock
        lines={[
          'Stack<String> stapel = new Stack<String>();',
          'stapel.push("Anna");',
          'stapel.push("Ben");',
          "stapel.pop();",
        ]}
      />
      <p className="text-center text-sm text-gray-700">
        {t("games.datenstrukturen.spielwiese.ask.top", { variable: "stapel" })}
      </p>
      <div className="flex gap-2">
        {["Anna", "Ben", "null"].map((option) => (
          <span
            key={option}
            className={`rounded-lg border-2 px-3 py-1 font-mono text-sm ${
              option === "Anna"
                ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                : "border-gray-200 bg-white text-gray-500"
            }`}
          >
            {option}
          </span>
        ))}
      </div>
    </div>
  );
}
