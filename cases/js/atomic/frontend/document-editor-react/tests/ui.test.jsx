import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function editBlock(blockId, value) {
  const editor = screen.getByTestId(`block-editor-${blockId}`);
  fireEvent.change(editor, { target: { value } });
  return editor;
}

function selectBlockText(blockId, start, end) {
  const editor = screen.getByTestId(`block-editor-${blockId}`);
  editor.focus();
  editor.setSelectionRange(start, end);
  fireEvent.select(editor);
  return editor;
}

describe("Document Editor", () => {
  it("renders the document workspace and its main panels", () => {
    render(<App />);

    expect(screen.getByTestId("document-editor")).toBeInTheDocument();
    expect(screen.getByTestId("document-title")).toHaveValue("Project Brief");
    expect(screen.getByTestId("document-blocks")).toBeInTheDocument();
    expect(screen.getByTestId("comment-list")).toBeInTheDocument();
    expect(screen.getByTestId("revision-history")).toBeInTheDocument();
    expect(screen.getByTestId("autosave-status")).toHaveTextContent("Saved");
  });

  it("edits the document title and marks the document unsaved", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("document-title"), {
      target: { value: "Updated Brief" },
    });

    expect(screen.getByTestId("document-title")).toHaveValue("Updated Brief");
    expect(screen.getByTestId("autosave-status")).toHaveTextContent(
      "Unsaved changes",
    );
  });

  it("edits structured content blocks", () => {
    render(<App />);

    editBlock("block-2", "Updated project description");

    expect(screen.getByTestId("block-editor-block-2")).toHaveValue(
      "Updated project description",
    );
  });

  it("supports adding each structured block type", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("block-add-paragraph"));
    fireEvent.click(screen.getByTestId("block-add-heading"));
    fireEvent.click(screen.getByTestId("block-add-bullet"));
    fireEvent.click(screen.getByTestId("block-add-quote"));

    const blocks = screen.getByTestId("document-blocks");

    expect(blocks.querySelectorAll("textarea")).toHaveLength(10);
    expect(screen.getAllByRole("combobox")).toHaveLength(10);
  });

  it("allows changing a block type", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("block-type-block-2"), {
      target: { value: "quote" },
    });

    expect(screen.getByTestId("block-type-block-2")).toHaveValue("quote");
  });

  it("removes a content block", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("block-remove-block-2"));

    expect(screen.queryByTestId("block-editor-block-2")).toBeNull();
  });

  it("creates a comment anchored to selected text", () => {
    render(<App />);

    selectBlockText("block-2", 28, 35);

    expect(screen.getByTestId("comment-selection")).toHaveTextContent(
      "project",
    );

    fireEvent.change(screen.getByTestId("comment-input"), {
      target: { value: "Please clarify this phrase." },
    });

    fireEvent.click(screen.getByTestId("comment-submit"));

    expect(screen.getByTestId("comment-list")).toHaveTextContent(
      "Please clarify this phrase.",
    );
    expect(screen.getByTestId("comment-list")).toHaveTextContent(
      "Anchored comment",
    );
  });

  it("does not create a comment without a text selection", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("comment-input"), {
      target: { value: "A general comment" },
    });

    expect(screen.getByTestId("comment-submit")).toBeDisabled();
  });

  it("marks a comment unresolved when its anchored text is removed", () => {
    render(<App />);

    const editor = selectBlockText("block-2", 28, 35);

    fireEvent.change(screen.getByTestId("comment-input"), {
      target: { value: "Clarify this." },
    });
    fireEvent.click(screen.getByTestId("comment-submit"));

    fireEvent.change(editor, {
      target: {
        value: "This description has changed completely.",
      },
    });

    expect(screen.getByTestId("comment-list")).toHaveTextContent(
      "Unresolved anchor",
    );
  });

  it("allows comments to be resolved and reopened", () => {
    render(<App />);

    selectBlockText("block-2", 28, 35);

    fireEvent.change(screen.getByTestId("comment-input"), {
      target: { value: "Review this." },
    });
    fireEvent.click(screen.getByTestId("comment-submit"));

    const resolveButton = screen.getByTestId("comment-resolve-comment-1");

    fireEvent.click(resolveButton);
    expect(screen.getByTestId("comment-list")).toHaveTextContent("Resolved");

    fireEvent.click(resolveButton);
    expect(screen.getByTestId("comment-list")).toHaveTextContent("Open");
  });

  it("shows added and removed content in the diff view", () => {
    render(<App />);

    editBlock("block-2", "A completely new description.");

    fireEvent.click(screen.getByTestId("revision-diff"));

    expect(screen.getByTestId("diff-view")).toBeInTheDocument();
    expect(screen.getByTestId("diff-removed")).toBeInTheDocument();
    expect(screen.getByTestId("diff-added")).toHaveTextContent(
      "A completely new description.",
    );
  });

  it("toggles the diff view", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("revision-diff"));
    expect(screen.getByTestId("diff-view")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("revision-diff"));
    expect(screen.queryByTestId("diff-view")).toBeNull();
  });

  it("restores a previous revision and marks it unsaved", async () => {
    vi.useFakeTimers();
    render(<App />);

    fireEvent.change(screen.getByTestId("document-title"), {
      target: { value: "Saved revision" },
    });

    await act(async () => {
      vi.advanceTimersByTime(550);
    });

    expect(screen.getByTestId("document-title")).toHaveValue("Saved revision");

    fireEvent.change(screen.getByTestId("document-title"), {
      target: { value: "Temporary change" },
    });

    const restoreButtons = screen.getAllByTestId("revision-restore");

    fireEvent.click(restoreButtons[1]);

    expect(screen.getByTestId("document-title")).toHaveValue("Project Brief");
    expect(screen.getByTestId("autosave-status")).toHaveTextContent(
      "Unsaved changes",
    );
  });

  it("autosaves changes after the debounce interval", async () => {
    vi.useFakeTimers();
    render(<App />);

    fireEvent.change(screen.getByTestId("document-title"), {
      target: { value: "Autosaved title" },
    });

    expect(localStorage.getItem("document-editor-react")).toBeNull();

    await act(async () => {
      vi.advanceTimersByTime(499);
    });

    expect(localStorage.getItem("document-editor-react")).toBeNull();

    await act(async () => {
      vi.advanceTimersByTime(1);
    });

    const saved = JSON.parse(localStorage.getItem("document-editor-react"));

    expect(saved.title).toBe("Autosaved title");
    expect(screen.getByTestId("autosave-status")).toHaveTextContent("Saved");
  });

  it("restores persisted document content after remounting", async () => {
    vi.useFakeTimers();

    const firstRender = render(<App />);

    fireEvent.change(screen.getByTestId("document-title"), {
      target: { value: "Persisted document" },
    });

    await act(async () => {
      vi.advanceTimersByTime(550);
    });

    firstRender.unmount();

    render(<App />);

    expect(screen.getByTestId("document-title")).toHaveValue(
      "Persisted document",
    );
  });

  it("falls back to the initial document when persisted data is malformed", () => {
    localStorage.setItem("document-editor-react", "{invalid json");

    render(<App />);

    expect(screen.getByTestId("document-title")).toHaveValue("Project Brief");
    expect(screen.getByTestId("document-blocks")).toBeInTheDocument();
  });

  it("creates a conflict when a remote update arrives during local edits", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("document-title"), {
      target: { value: "My local changes" },
    });

    fireEvent.click(screen.getByTestId("conflict-simulate-remote"));

    expect(screen.getByTestId("conflict-panel")).toBeInTheDocument();
    expect(screen.getByTestId("document-title")).toHaveValue(
      "My local changes",
    );
  });

  it("keeps local changes when the user resolves a conflict locally", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("document-title"), {
      target: { value: "Keep this version" },
    });

    fireEvent.click(screen.getByTestId("conflict-simulate-remote"));
    fireEvent.click(screen.getByTestId("conflict-keep-local"));

    expect(screen.queryByTestId("conflict-panel")).toBeNull();
    expect(screen.getByTestId("document-title")).toHaveValue(
      "Keep this version",
    );
    expect(screen.getByTestId("autosave-status")).toHaveTextContent(
      "Unsaved changes",
    );
  });

  it("accepts the remote version when the user resolves a conflict remotely", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("document-title"), {
      target: { value: "Local version" },
    });

    fireEvent.click(screen.getByTestId("conflict-simulate-remote"));
    fireEvent.click(screen.getByTestId("conflict-use-remote"));

    expect(screen.queryByTestId("conflict-panel")).toBeNull();
    expect(screen.getByTestId("document-title")).toHaveValue("Project Brief");
    expect(screen.getByTestId("block-editor-block-1")).toHaveValue(
      "Project Overview (remote update)",
    );
  });

  it("applies a remote update directly when there are no local edits", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("conflict-simulate-remote"));

    expect(screen.queryByTestId("conflict-panel")).toBeNull();
    expect(screen.getByTestId("block-editor-block-1")).toHaveValue(
      "Project Overview (remote update)",
    );
  });
});
