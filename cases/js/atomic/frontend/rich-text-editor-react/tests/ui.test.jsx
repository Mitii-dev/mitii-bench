import React from "react";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { App } from "../src/App.jsx";

afterEach(() => {
  cleanup();
});

function setEditorValue(value) {
  const editor = screen.getByTestId("markdown-input");
  fireEvent.change(editor, { target: { value } });
  return editor;
}

function selectText(editor, start, end) {
  editor.focus();
  editor.setSelectionRange(start, end);
  fireEvent.select(editor);
}

describe("Rich Text Editor", () => {
  it("renders the editor, toolbar, history controls, and preview", () => {
    render(<App />);

    expect(screen.getByTestId("rich-text-editor")).toBeInTheDocument();
    expect(screen.getByTestId("markdown-input")).toBeInTheDocument();
    expect(screen.getByTestId("markdown-preview")).toBeInTheDocument();
    expect(screen.getByTestId("history-undo")).toBeDisabled();
    expect(screen.getByTestId("history-redo")).toBeDisabled();
  });

  it("renders all formatting controls", () => {
    render(<App />);

    [
      "format-bold",
      "format-italic",
      "format-strikethrough",
      "format-inline-code",
      "format-heading",
      "format-unordered-list",
      "format-ordered-list",
      "format-blockquote",
      "format-link",
      "format-code-block",
    ].forEach((id) => {
      expect(screen.getByTestId(id)).toBeInTheDocument();
    });
  });

  it("renders the initial Markdown preview", () => {
    render(<App />);

    const preview = screen.getByTestId("markdown-preview");

    expect(preview.querySelector("h1")).not.toBeNull();
    expect(preview.querySelector("strong")).not.toBeNull();
    expect(preview.querySelector("em")).not.toBeNull();
    expect(preview.querySelector("blockquote")).not.toBeNull();
    expect(preview.querySelector("ul")).not.toBeNull();
    expect(preview.querySelector("pre code")).not.toBeNull();
  });

  it("wraps selected text in bold Markdown and preserves the selection", () => {
    render(<App />);

    const editor = setEditorValue("hello world");
    selectText(editor, 6, 11);

    fireEvent.click(screen.getByTestId("format-bold"));

    expect(editor).toHaveValue("hello **world**");
    expect(editor.selectionStart).toBe(8);
    expect(editor.selectionEnd).toBe(13);
  });

  it("inserts formatting markers around the caret when no text is selected", () => {
    render(<App />);

    const editor = setEditorValue("hello");
    selectText(editor, 5, 5);

    fireEvent.click(screen.getByTestId("format-bold"));

    expect(editor).toHaveValue("hello****");
    expect(editor.selectionStart).toBe(7);
    expect(editor.selectionEnd).toBe(7);
  });

  it("wraps selected text in italic Markdown", () => {
    render(<App />);

    const editor = setEditorValue("some text");
    selectText(editor, 0, 4);

    fireEvent.click(screen.getByTestId("format-italic"));

    expect(editor).toHaveValue("*some* text");
  });

  it("wraps selected text in strikethrough Markdown", () => {
    render(<App />);

    const editor = setEditorValue("remove this");
    selectText(editor, 7, 11);

    fireEvent.click(screen.getByTestId("format-strikethrough"));

    expect(editor).toHaveValue("remove ~~this~~");
  });

  it("wraps selected text in inline code markers", () => {
    render(<App />);

    const editor = setEditorValue("const value = 1");
    selectText(editor, 6, 11);

    fireEvent.click(screen.getByTestId("format-inline-code"));

    expect(editor).toHaveValue("const `value` = 1");
  });

  it("applies heading syntax to the selected line", () => {
    render(<App />);

    const editor = setEditorValue("My heading\nAnother line");
    selectText(editor, 0, 10);

    fireEvent.click(screen.getByTestId("format-heading"));

    expect(editor).toHaveValue("## My heading\nAnother line");
  });

  it("applies unordered list syntax to selected lines", () => {
    render(<App />);

    const editor = setEditorValue("First\nSecond");
    selectText(editor, 0, 12);

    fireEvent.click(screen.getByTestId("format-unordered-list"));

    expect(editor).toHaveValue("- First\n- Second");
  });

  it("applies ordered list syntax to selected lines", () => {
    render(<App />);

    const editor = setEditorValue("First\nSecond");
    selectText(editor, 0, 12);

    fireEvent.click(screen.getByTestId("format-ordered-list"));

    expect(editor).toHaveValue("1. First\n1. Second");
  });

  it("applies blockquote syntax to selected lines", () => {
    render(<App />);

    const editor = setEditorValue("Quoted text");
    selectText(editor, 0, 12);

    fireEvent.click(screen.getByTestId("format-blockquote"));

    expect(editor).toHaveValue("> Quoted text");
  });

  it("inserts a Markdown link around selected text", () => {
    render(<App />);

    const editor = setEditorValue("OpenAI");
    selectText(editor, 0, 6);

    fireEvent.click(screen.getByTestId("format-link"));

    expect(editor).toHaveValue("[OpenAI](https://example.com)");
  });

  it("inserts fenced code block markers around selected text", () => {
    render(<App />);

    const editor = setEditorValue("const x = 1;");
    selectText(editor, 0, 12);

    fireEvent.click(screen.getByTestId("format-code-block"));

    expect(editor).toHaveValue("```\nconst x = 1;\n```");
  });

  it("updates the preview when editor content changes", () => {
    render(<App />);

    setEditorValue("# Updated title\n\n**Updated content**");

    const preview = screen.getByTestId("markdown-preview");

    expect(preview.querySelector("h1")).toHaveTextContent("Updated title");
    expect(preview.querySelector("strong")).toHaveTextContent(
      "Updated content",
    );
  });

  it("updates the active state when selected text is formatted", () => {
    render(<App />);

    const editor = setEditorValue("**selected**");
    selectText(editor, 2, 10);

    expect(screen.getByTestId("format-bold")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("undoes and redoes an editor change", () => {
    render(<App />);

    const editor = setEditorValue("Changed content");

    expect(editor).toHaveValue("Changed content");
    expect(screen.getByTestId("history-undo")).toBeEnabled();

    fireEvent.click(screen.getByTestId("history-undo"));

    expect(editor).not.toHaveValue("Changed content");

    fireEvent.click(screen.getByTestId("history-redo"));

    expect(editor).toHaveValue("Changed content");
  });

  it("disables undo and redo when history is unavailable", () => {
    render(<App />);

    expect(screen.getByTestId("history-undo")).toBeDisabled();
    expect(screen.getByTestId("history-redo")).toBeDisabled();

    setEditorValue("New content");

    expect(screen.getByTestId("history-undo")).toBeEnabled();
    expect(screen.getByTestId("history-redo")).toBeDisabled();
  });

  it("does not render raw HTML as executable elements", () => {
    render(<App />);

    setEditorValue(
      '<img src="x" onerror="alert(1)" /><script>alert(1)</script>',
    );

    const preview = screen.getByTestId("markdown-preview");

    expect(preview.querySelector("img")).toBeNull();
    expect(preview.querySelector("script")).toBeNull();
    expect(preview.textContent).toContain("<img");
    expect(preview.textContent).toContain("<script>");
  });

  it("does not create links with unsafe protocols", () => {
    render(<App />);

    setEditorValue("[Unsafe link](javascript:alert(1))");

    const preview = screen.getByTestId("markdown-preview");

    expect(preview.querySelector("a")).toBeNull();
    expect(preview.textContent).toContain("Unsafe link");
  });

  it("renders safe links with protective target attributes", () => {
    render(<App />);

    setEditorValue("[Example](https://example.com)");

    const link = screen.getByTestId("markdown-preview").querySelector("a");

    expect(link).not.toBeNull();
    expect(link).toHaveAttribute("href", "https://example.com");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("renders malformed Markdown without crashing", () => {
    render(<App />);

    setEditorValue("**unfinished bold\n```js\nconst x = <tag>\n");

    expect(screen.getByTestId("markdown-preview")).toBeInTheDocument();
    expect(screen.getByTestId("markdown-input")).toHaveValue(
      "**unfinished bold\n```js\nconst x = <tag>\n",
    );
  });
});
