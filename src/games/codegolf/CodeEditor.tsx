import { useEffect, useRef } from "react";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { java } from "@codemirror/lang-java";
import {
  HighlightStyle,
  bracketMatching,
  indentOnInput,
  indentUnit,
  syntaxHighlighting,
} from "@codemirror/language";
import { EditorState } from "@codemirror/state";
import { EditorView, keymap, lineNumbers } from "@codemirror/view";
import { tags } from "@lezer/highlight";

/** The colours of the Java listings (src/games/java/components/CodeBlock.tsx). */
const colours = HighlightStyle.define([
  { tag: [tags.keyword, tags.modifier], color: "var(--color-purple-600)", fontWeight: "600" },
  { tag: [tags.bool, tags.null], color: "var(--color-purple-600)" },
  { tag: [tags.typeName, tags.standard(tags.typeName)], color: "var(--color-indigo-700)", fontWeight: "600" },
  { tag: [tags.string, tags.character], color: "var(--color-emerald-700)" },
  { tag: tags.number, color: "var(--color-orange-700)" },
  { tag: tags.comment, color: "var(--color-slate-500)", fontStyle: "italic" },
]);

const theme = EditorView.theme({
  "&": { fontSize: "0.875rem", backgroundColor: "white", borderRadius: "0.5rem" },
  "&.cm-focused": { outline: "none" },
  ".cm-scroller": { fontFamily: "var(--font-mono)", lineHeight: "1.5", maxHeight: "26rem" },
  ".cm-content, .cm-gutter": { minHeight: "16rem" },
  ".cm-gutters": {
    backgroundColor: "var(--color-slate-50)",
    color: "var(--color-slate-500)",
    border: "none",
    borderRadius: "0.5rem 0 0 0.5rem",
  },
});

export interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  /** Ctrl or Cmd + Enter. */
  onSubmit: () => void;
  /** Id of the element that names the field. */
  labelledBy: string;
  maxLength: number;
}

/**
 * CodeMirror for Java. It suggests and closes nothing by itself: which
 * characters are in the program is the whole game. Tab is left alone, so the
 * keyboard can get out of the field again.
 */
export default function CodeEditor({
  value,
  onChange,
  onSubmit,
  labelledBy,
  maxLength,
}: CodeEditorProps) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  // The editor is built once and calls whatever the last render handed in.
  const latest = useRef({ value, onChange, onSubmit });
  useEffect(() => {
    latest.current = { value, onChange, onSubmit };
  });

  useEffect(() => {
    const submit = () => {
      latest.current.onSubmit();
      return true;
    };
    const editor = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: latest.current.value,
        extensions: [
          // Before the default keys, where Mod-Enter opens a new line.
          keymap.of([
            { key: "Mod-Enter", run: submit },
            { key: "Ctrl-Enter", run: submit },
            ...historyKeymap,
            ...defaultKeymap,
          ]),
          history(),
          lineNumbers(),
          EditorView.lineWrapping,
          java(),
          indentUnit.of("    "),
          indentOnInput(),
          bracketMatching(),
          syntaxHighlighting(colours),
          theme,
          EditorView.contentAttributes.of({
            "aria-labelledby": labelledBy,
            autocapitalize: "off",
            autocorrect: "off",
            spellcheck: "false",
          }),
          EditorState.changeFilter.of(
            (change) =>
              change.newDoc.length <= maxLength || change.newDoc.length < change.startState.doc.length,
          ),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) latest.current.onChange(update.state.doc.toString());
          }),
        ],
      }),
    });
    view.current = editor;
    return () => {
      editor.destroy();
      view.current = null;
    };
  }, [labelledBy, maxLength]);

  // A program loaded from outside; undo brings the old one back.
  useEffect(() => {
    const editor = view.current;
    if (!editor || editor.state.doc.toString() === value) return;
    editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: value } });
  }, [value]);

  return (
    <div
      ref={host}
      className="overflow-hidden rounded-lg border-2 border-gray-200 focus-within:border-game-400"
    />
  );
}
