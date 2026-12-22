import { useTranslation } from "react-i18next";
import { commands, opKey, type Kind } from "../../../shared/games/golf";

/**
 * How a command is shown. The number commands get their maths signs — `· 2`
 * and `: 2` in German, `× 2` and `÷ 2` in English, a real minus — the others
 * are shown as they are typed. `parse` reads both, so a label can go straight
 * into the program field.
 */
export function useOpLabel() {
  const { t } = useTranslation();
  return (kind: Kind, op: string) =>
    kind === "number" && commands.number.includes(op)
      ? t("games.golf.label." + opKey(op))
      : op;
}

/** A number as maths writes it: a minus sign, not a hyphen. */
export function signed(value: string) {
  return value.replace("-", "−");
}
