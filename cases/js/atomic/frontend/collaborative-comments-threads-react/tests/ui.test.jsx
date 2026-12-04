import { afterEach, describe, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { App, INITIAL_DOCUMENT } from "../src/App.jsx";

afterEach(() => {
  cleanup();
});

function selectRange(start, end) {
  const editor = screen.getByTestId("document-editor");
  editor.setSelectionRange(start, end);
  fireEvent.select(editor);
  return editor;
}

describe("Threaded Review Comments", () => {
  it("renders the editor and existing anchored threads", () => {
    render(<App />);

    expect(screen.getByTestId("comment-review")).toBeTruthy();
    expect(screen.getByTestId("document-editor")).toBeTruthy();
    expect(screen.getByTestId("thread-list")).toBeTruthy();
    expect(screen.getByTestId("thread-thread-1")).toBeTruthy();
    expect(screen.getByTestId("thread-anchor-thread-1").textContent).toContain(
      "service",
    );
    expect(screen.getByTestId("thread-count").textContent).toContain("1");
    expect(screen.getByTestId("open-thread-count").textContent).toContain("1");
  });

  it("creates a thread for a selected non-empty text range", () => {
    render(<App />);

    const start = INITIAL_DOCUMENT.indexOf("incoming request");
    const end = start + "incoming request".length;

    selectRange(start, end);

    fireEvent.change(screen.getByTestId("comment-input"), {
      target: { value: "Please clarify this requirement." },
    });

    fireEvent.click(screen.getByTestId("add-comment"));

    expect(screen.getByTestId("thread-thread-2")).toBeTruthy();
    expect(screen.getByTestId("thread-anchor-thread-2").textContent).toContain(
      "incoming request",
    );
    expect(screen.getByTestId("thread-thread-2").textContent).toContain(
      "Please clarify this requirement.",
    );
    expect(screen.getByTestId("thread-count").textContent).toContain("2");
  });

  it("does not create a thread without a valid text selection", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("comment-input"), {
      target: { value: "A comment without an anchor" },
    });

    expect(screen.getByTestId("add-comment").disabled).toBe(true);
    expect(screen.getByTestId("thread-count").textContent).toContain("1");
  });

  it("shifts anchors when text is inserted before an existing range", () => {
    render(<App />);

    const editor = screen.getByTestId("document-editor");
    fireEvent.change(editor, {
      target: { value: `PREFIX ${INITIAL_DOCUMENT}` },
    });

    fireEvent.click(screen.getByTestId("thread-anchor-thread-1"));

    expect(editor.selectionStart).toBe(11);
    expect(editor.selectionEnd).toBe(18);
    expect(screen.getByTestId("thread-anchor-thread-1").textContent).toContain(
      "service",
    );
  });

  it("updates the quoted anchor when text inside its range is edited", () => {
    render(<App />);

    const editor = screen.getByTestId("document-editor");
    const updated = INITIAL_DOCUMENT.replace("service", "platform");

    fireEvent.change(editor, { target: { value: updated } });

    expect(screen.getByTestId("thread-anchor-thread-1").textContent).toContain(
      "platform",
    );
  });

  it("preserves anchors when text after their range is edited", () => {
    render(<App />);

    const editor = screen.getByTestId("document-editor");
    const updated = `${INITIAL_DOCUMENT} Additional documentation.`;

    fireEvent.change(editor, { target: { value: updated } });

    expect(screen.getByTestId("thread-anchor-thread-1").textContent).toContain(
      "service",
    );
  });

  it("supports replies without changing the original comment", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("reply-input-thread-1"), {
      target: { value: "I will update the specification." },
    });

    fireEvent.click(screen.getByTestId("add-reply-thread-1"));

    const thread = screen.getByTestId("thread-thread-1");

    expect(thread.textContent).toContain(
      "Can we clarify which service owns this validation?",
    );
    expect(thread.textContent).toContain(
      "The API gateway should handle the initial validation.",
    );
    expect(thread.textContent).toContain("I will update the specification.");
  });

  it("does not add an empty reply", () => {
    render(<App />);

    const thread = screen.getByTestId("thread-thread-1");
    const initialReplies = thread.querySelectorAll("div").length;

    fireEvent.change(screen.getByTestId("reply-input-thread-1"), {
      target: { value: "   " },
    });

    expect(screen.getByTestId("add-reply-thread-1").disabled).toBe(true);
    fireEvent.click(screen.getByTestId("add-reply-thread-1"));

    expect(thread.querySelectorAll("div").length).toBe(initialReplies);
    expect(screen.getByTestId("reply-input-thread-1").value).toBe("   ");
    expect(thread.textContent).toContain(
      "The API gateway should handle the initial validation.",
    );
  });

  it("resolves and reopens a thread without losing its replies", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("resolve-thread-thread-1"));

    expect(screen.getByTestId("resolved-thread-count").textContent).toContain(
      "1",
    );
    expect(screen.getByTestId("open-thread-count").textContent).toContain("0");
    expect(screen.getByTestId("reopen-thread-thread-1")).toBeTruthy();

    fireEvent.click(screen.getByTestId("reopen-thread-thread-1"));

    const thread = screen.getByTestId("thread-thread-1");
    expect(screen.getByTestId("open-thread-count").textContent).toContain("1");
    expect(thread.textContent).toContain(
      "The API gateway should handle the initial validation.",
    );
  });

  it("filters threads by open and resolved status", () => {
    render(<App />);

    const start = INITIAL_DOCUMENT.indexOf("incoming request");
    selectRange(start, start + "incoming request".length);

    fireEvent.change(screen.getByTestId("comment-input"), {
      target: { value: "Review this phrase." },
    });
    fireEvent.click(screen.getByTestId("add-comment"));

    fireEvent.click(screen.getByTestId("resolve-thread-thread-1"));
    fireEvent.click(screen.getByTestId("filter-open"));

    expect(screen.getByTestId("thread-thread-2")).toBeTruthy();
    expect(screen.queryByTestId("thread-thread-1")).toBeNull();

    fireEvent.click(screen.getByTestId("filter-resolved"));

    expect(screen.getByTestId("thread-thread-1")).toBeTruthy();
    expect(screen.queryByTestId("thread-thread-2")).toBeNull();

    fireEvent.click(screen.getByTestId("filter-all"));

    expect(screen.getByTestId("thread-thread-1")).toBeTruthy();
    expect(screen.getByTestId("thread-thread-2")).toBeTruthy();
  });

  it("navigates to a thread's anchored range", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("thread-anchor-thread-1"));

    const editor = screen.getByTestId("document-editor");
    expect(editor.selectionStart).toBe(4);
    expect(editor.selectionEnd).toBe(11);
  });
});
