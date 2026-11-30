import { useTranslation } from "react-i18next";
import type { StructureKind } from "../../../../shared/games/datenstrukturen";

/**
 * One of the three structures, drawn the way the chapter's Objektdiagramme
 * and the Spielwiese draw it: a Stapel grows upwards with the top element on
 * top, a Schlange runs left to right with the front at the left, a Liste runs
 * left to right with the aktuelles Element marked.
 *
 * `elements` is in visual order (top/front/first first); `current` is the
 * Liste's access index, -1 when there is none; `highlight` marks the element
 * the last question was about (top/front) in the reveal and the flash.
 */
export default function Structure({
  kind,
  elements,
  current = -1,
  highlight = -1,
  className = "",
}: {
  kind: StructureKind;
  elements: string[];
  current?: number;
  highlight?: number;
  className?: string;
}) {
  const { t } = useTranslation();
  const vertical = kind === "stapel";

  const cell = (value: string, index: number) => {
    const isCurrent = kind === "liste" && index === current;
    const isHighlight = index === highlight;
    return (
      <div
        key={index}
        className={`grid min-w-14 place-items-center rounded-lg border-2 px-3 py-2 font-mono text-sm font-semibold ${
          isHighlight
            ? "border-game-solid bg-game-100 text-game-ink"
            : isCurrent
              ? "border-game-solid bg-game-50 text-game-ink ring-2 ring-game-300"
              : "border-gray-300 bg-white text-gray-800"
        }`}
      >
        {value}
      </div>
    );
  };

  return (
    <div className={`flex flex-col items-center gap-1 ${className}`}>
      <span className="text-xs font-medium uppercase tracking-wide text-gray-400">
        {t(`games.datenstrukturen.structureLabel.${kind}`)}
      </span>
      {elements.length === 0 ? (
        <div className="grid place-items-center rounded-xl border-2 border-dashed border-gray-300 px-6 py-3 text-sm italic text-gray-400">
          {t("games.datenstrukturen.empty")}
        </div>
      ) : (
        <div
          className={`flex ${vertical ? "flex-col" : "flex-row flex-wrap justify-center"} items-center gap-1.5 rounded-xl border-2 border-gray-200 bg-gray-50 p-2`}
          role="img"
          aria-label={`${t(`games.datenstrukturen.structureLabel.${kind}`)}: ${elements.join(", ")}`}
        >
          {elements.map((value, index) => cell(value, index))}
        </div>
      )}
      {kind === "stapel" && elements.length > 0 && (
        <span className="text-xs text-gray-400">{t("games.datenstrukturen.top")}</span>
      )}
      {kind === "schlange" && elements.length > 0 && (
        <span className="text-xs text-gray-400">{t("games.datenstrukturen.front")}</span>
      )}
      {kind === "liste" && current >= 0 && (
        <span className="text-xs text-gray-400">{t("games.datenstrukturen.current")}</span>
      )}
    </div>
  );
}
