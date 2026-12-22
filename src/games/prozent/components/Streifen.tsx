/**
 * A Prozentstreifen: a bar from 0 % to 100 % with a coloured share.
 *
 * `marks` are drawn as ticks under the bar with their label — the estimate
 * and the true value once a question is revealed. Pure presentation; the
 * share comes in as a number from 0 to 100.
 */
export default function Streifen({
  percent,
  marks = [],
  label,
}: {
  percent: number;
  marks?: { at: number; label: string; tone: "right" | "wrong" | "neutral" }[];
  /** What a screen reader hears for the bar. */
  label: string;
}) {
  const tone = {
    right: "bg-emerald-600 text-emerald-700",
    wrong: "bg-rose-500 text-rose-600",
    neutral: "bg-gray-500 text-gray-600",
  };
  return (
    <div className="w-full max-w-xl px-6">
      <div
        role="img"
        aria-label={label}
        className="relative h-14 w-full overflow-hidden rounded-md border-2 border-gray-700 bg-white"
      >
        <div className="absolute inset-y-0 left-0 bg-game-solid" style={{ width: `${percent}%` }} />
      </div>
      <div className="relative mt-1 h-16 text-sm text-gray-500">
        <span className="absolute left-0 -translate-x-1/2">0 %</span>
        <span className="absolute right-0 translate-x-1/2">100 %</span>
        {marks.map((mark, index) => {
          // Two marks close together: the second label goes a line lower, on a longer tick.
          const crowded = index > 0 && Math.abs(mark.at - marks[index - 1].at) < 12;
          return (
            <span
              key={index}
              className="absolute top-0 flex -translate-x-1/2 flex-col items-center"
              style={{ left: `${mark.at}%` }}
            >
              <span
                className={`${crowded ? "h-8" : "h-3"} w-0.5 ${tone[mark.tone].split(" ")[0]}`}
              />
              <span className={`font-semibold ${tone[mark.tone].split(" ")[1]}`}>{mark.label}</span>
            </span>
          );
        })}
      </div>
    </div>
  );
}
