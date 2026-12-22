import CodeBlock from "../java/components/CodeBlock";
import { size } from "../../../shared/games/codegolf";
import { useTranslation } from "react-i18next";

const steps = [
  ["int sum = 0;", "sum = sum + 5;"],
  ["int s=0;", "s+=5;"],
  ["int s=5;"],
];

/** The same thing said three times, shorter each time. */
export default function RulesExample() {
  const { t } = useTranslation();
  return (
    <div className="w-full max-w-sm space-y-2">
      {steps.map((lines) => (
        <CodeBlock key={lines[0]} lines={lines} compact>
          <div className="px-3 text-right text-xs font-bold text-game-ink">
            {t("games.codegolf.characters", { count: size(lines.join("\n")) })}
          </div>
        </CodeBlock>
      ))}
    </div>
  );
}
