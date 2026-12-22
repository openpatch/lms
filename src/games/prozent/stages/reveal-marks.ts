import {
  SCHAETZEN_RIGHT_WITHIN,
  formatPercent,
  type SchaetzenQuestion,
} from "../../../../shared/games/prozent";

/** The estimate beside the true share, as marks on a Prozentstreifen. */
export function revealMarks(question: SchaetzenQuestion, estimate: number | null) {
  const right = estimate != null && Math.abs(estimate - question.percent) <= SCHAETZEN_RIGHT_WITHIN;
  return [
    ...(estimate != null
      ? [
          {
            at: estimate,
            label: `${estimate} %`,
            tone: (right ? "right" : "wrong") as "right" | "wrong",
          },
        ]
      : []),
    ...(estimate == null || Math.abs(estimate - question.percent) >= 1
      ? [{ at: question.percent, label: formatPercent(question.percent), tone: "neutral" as const }]
      : []),
  ];
}
