import { cleanup, render, screen } from "@testing-library/react";
import axe from "axe-core";
import { afterEach, expect, it, vi } from "vitest";
import CodeEditor from "./CodeEditor";

afterEach(cleanup);

// The stage loads the editor lazily, so src/a11y.test.tsx only sees the gap it
// will fill.
it("is a named text field that follows its value", async () => {
  const onChange = vi.fn();
  const editor = (value: string) => (
    <>
      <span id="name">Programm</span>
      <CodeEditor
        value={value}
        onChange={onChange}
        onSubmit={() => {}}
        labelledBy="name"
        maxLength={50}
      />
    </>
  );
  const { container, rerender } = render(editor("int a;"));
  const field = screen.getByRole("textbox", { name: "Programm" });
  expect(field.textContent).toBe("int a;");
  rerender(editor("int b;"));
  expect(field.textContent).toBe("int b;");
  expect(onChange).toHaveBeenLastCalledWith("int b;");

  const { violations } = await axe.run(container, {
    rules: { "color-contrast": { enabled: false }, region: { enabled: false } },
  });
  expect(violations.map((violation) => violation.id)).toEqual([]);
});
