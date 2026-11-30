import Block, {
  CodeLine as Line,
  type CodeBlockProps,
  type Language,
} from "../../../components/CodeBlock";

/**
 * A listing from the Lineare-Datenstrukturen chapter: the Abitur classes
 * Stack, Queue and List with their methods, `IO.println`, and `null` — the
 * highlighting knows those and nothing else. The layout of the block itself
 * is src/components/CodeBlock.tsx.
 */

const KEYWORDS = new Set(["new", "void"]);

const TYPES = new Set(["Stack", "Queue", "List", "String", "IO"]);

const CONSTANTS = new Set(["true", "false", "null"]);

const CALLS = new Set([
  "println",
  "push",
  "pop",
  "top",
  "isEmpty",
  "enqueue",
  "dequeue",
  "front",
  "hasAccess",
  "toFirst",
  "toLast",
  "next",
  "getContent",
  "setContent",
  "insert",
  "append",
  "remove",
]);

const TOKEN = /("[^"]*"?|\d+\.?\d*|[A-Za-z_][A-Za-z_0-9]*|[\s\S])/g;

function classify(token: string): string {
  if (token.startsWith('"')) return "text-emerald-700";
  if (/^\d/.test(token)) return "text-orange-600";
  if (KEYWORDS.has(token)) return "text-purple-600 font-semibold";
  if (CONSTANTS.has(token)) return "text-purple-600";
  if (TYPES.has(token)) return "text-indigo-700 font-semibold";
  if (CALLS.has(token)) return "text-sky-700";
  return "";
}

const language: Language = { token: TOKEN, classify };

export function CodeLine({ text }: { text: string }) {
  return <Line text={text} language={language} />;
}

export type { CodeBlockProps };

export default function CodeBlock(props: CodeBlockProps) {
  return <Block {...props} language={language} />;
}
