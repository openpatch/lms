import { useTranslation } from "react-i18next";
import type { StageProps } from "../../../lib/game-registry";
import { liveAverageMs, liveTally } from "../../../../shared/framework";
import type {
  SpielwieseEvent,
  SpielwieseExtra,
} from "../../../../shared/games/datenstrukturen";
import { BADGE, MARK } from "../../../components/review-badges";
import { SlotLine } from "../../../components/review-parts";
import CodeBlock from "../components/CodeBlock";
import Structure from "../components/Structure";

/**
 * What a round of Spielwiese came to: the tally (hits, misses, best streak,
 * average reaction), and under it every event walked back with its verdict —
 * what was picked against what `top()`/`front()` gave, and the structure the
 * sequence ended on. The picks come from the player's own settled entries;
 * events never settled read off the round-over reveal.
 */
export default function SpielwieseSummary({ data, playerId }: StageProps) {
  const { t } = useTranslation();
  const tally = liveTally(data, playerId);
  const average = liveAverageMs(tally);
  const { events, settled } = data.extra as unknown as SpielwieseExtra;
  const byId = new Map((settled?.[playerId] ?? []).map((entry) => [entry.id, entry]));

  const rows: { label: string; value: string; tone: string }[] = [
    {
      label: t("games.datenstrukturen.summary.hits"),
      value: String(tally.hits),
      tone: "text-emerald-600",
    },
    {
      label: t("games.datenstrukturen.summary.misses"),
      value: String(tally.misses),
      tone: "text-gray-400",
    },
    {
      label: t("games.datenstrukturen.summary.streak"),
      value: String(tally.bestStreak),
      tone: "text-game-ink",
    },
    ...(average != null
      ? [
          {
            label: t("games.datenstrukturen.summary.average"),
            value: `${average} ms`,
            tone: "text-game-ink",
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        {rows.map((row) => (
          <div
            key={row.label}
            className="rounded-lg border-2 border-gray-200 bg-white px-3 py-2 text-center"
          >
            <div className={`text-2xl font-bold tabular-nums ${row.tone}`}>{row.value}</div>
            <div className="text-xs text-gray-500">{row.label}</div>
          </div>
        ))}
      </div>

      <ol className="space-y-2">
        {events.map((event: SpielwieseEvent) => {
          const entry = byId.get(event.id);
          const truth = entry?.truth ?? event.options[event.answerIndex];
          const state = entry == null ? "missing" : entry.correct ? "correct" : "wrong";
          const picked =
            entry != null && Number.isInteger(entry.pick) ? event.options[entry.pick] : undefined;
          const elements = entry?.elements ?? event.elements;
          return (
            <li
              key={event.id}
              className="flex items-start gap-3 rounded-lg border-2 border-gray-200 bg-white px-3 py-2"
            >
              <span
                className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-sm font-bold ${BADGE[state]}`}
                aria-label={t(`game.answer.${state}`)}
              >
                {MARK[state]}
              </span>
              <div className="min-w-0 flex-1 space-y-1">
                <CodeBlock lines={event.code} compact className="max-w-full" />
                <p className="text-sm text-gray-800">
                  {t(`games.datenstrukturen.spielwiese.ask.${event.ask}`, {
                    variable: event.kind,
                  })}
                </p>
                <SlotLine
                  label={t("game.yourAnswer")}
                  given={picked != null ? <span className="font-mono">{picked}</span> : undefined}
                  truth={<span className="font-mono">{truth}</span>}
                  correct={state === "correct"}
                />
                {elements.length > 0 && (
                  <Structure kind={event.kind} elements={elements} highlight={0} />
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
