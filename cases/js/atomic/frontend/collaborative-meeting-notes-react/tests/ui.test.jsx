import { afterEach, describe, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

afterEach(cleanup);

describe("Live Meeting Notes Workspace", () => {
  it("renders notes, action items, participant presence, and revision history", () => {
    render(<App />);

    expect(screen.getByTestId("meeting-workspace")).toBeTruthy();
    expect(screen.getByTestId("meeting-notes").value).toContain(
      "Review the current sprint progress",
    );
    expect(screen.getByTestId("action-item-list").textContent).toContain(
      "Finalize the sprint report",
    );
    expect(screen.getByTestId("participant-presence").textContent).toContain(
      "Alice",
    );
    expect(screen.getByTestId("participant-presence").textContent).toContain(
      "Bob",
    );
    expect(screen.getByTestId("revision-history")).toBeTruthy();
  });

  it("saves changed notes and records a revision", () => {
    render(<App />);

    const notes = screen.getByTestId("meeting-notes");

    fireEvent.change(notes, {
      target: { value: "Updated sprint planning notes." },
    });
    fireEvent.click(screen.getByTestId("save-notes"));

    expect(screen.getByTestId("notes-last-updated").textContent).toContain(
      "Alice",
    );
    expect(screen.getByTestId("revision-history").textContent).toContain(
      "Updated meeting notes",
    );
    expect(screen.getByTestId("meeting-feedback").textContent).toContain(
      "Alice saved",
    );
  });

  it("does not create a revision when notes have not changed", () => {
    render(<App />);

    const history = screen.getByTestId("revision-history");
    const initialCount = within(history).getAllByRole("article").length;

    fireEvent.click(screen.getByTestId("save-notes"));

    expect(within(history).getAllByRole("article")).toHaveLength(initialCount);
    expect(screen.getByTestId("meeting-feedback").textContent).toContain(
      "No changes to save",
    );
  });

  it("rejects empty meeting notes", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("meeting-notes"), {
      target: { value: "   " },
    });
    fireEvent.click(screen.getByTestId("save-notes"));

    expect(screen.getByTestId("meeting-feedback").textContent).toContain(
      "cannot be empty",
    );
  });

  it("adds an action item with the selected assignee", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("action-item-input"), {
      target: { value: "Prepare release checklist" },
    });
    fireEvent.change(screen.getByTestId("action-item-assignee"), {
      target: { value: "Bob" },
    });
    fireEvent.click(screen.getByTestId("add-action-item"));

    const list = screen.getByTestId("action-item-list");

    expect(list.textContent).toContain("Prepare release checklist");
    expect(list.textContent).toContain("Assigned to Bob");
    expect(screen.getByTestId("revision-history").textContent).toContain(
      "Created action item: Prepare release checklist",
    );
  });

  it("rejects an empty action item", () => {
    render(<App />);

    const list = screen.getByTestId("action-item-list");
    const initialCount = within(list).getAllByRole("article").length;

    fireEvent.change(screen.getByTestId("action-item-input"), {
      target: { value: "   " },
    });
    fireEvent.click(screen.getByTestId("add-action-item"));

    expect(within(list).getAllByRole("article")).toHaveLength(initialCount);
    expect(screen.getByTestId("meeting-feedback").textContent).toContain(
      "Enter an action item",
    );
  });

  it("toggles an action item and records the change", () => {
    render(<App />);

    const checkbox = screen.getByTestId("toggle-action-item-action-1");

    expect(checkbox.checked).toBe(false);

    fireEvent.click(checkbox);

    expect(checkbox.checked).toBe(true);
    expect(screen.getByTestId("revision-history").textContent).toContain(
      "Completed action item: Finalize the sprint report",
    );

    fireEvent.click(checkbox);

    expect(checkbox.checked).toBe(false);
    expect(screen.getByTestId("revision-history").textContent).toContain(
      "Reopened action item: Finalize the sprint report",
    );
  });

  it("switches the active participant", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("participant-select"), {
      target: { value: "Bob" },
    });

    expect(screen.getByTestId("active-participant").textContent).toBe("Bob");
    expect(screen.getByTestId("action-item-assignee").value).toBe("Bob");
  });

  it("applies a simulated remote notes update and records its author", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("simulate-remote-edit"));

    expect(screen.getByTestId("meeting-notes").value).toContain(
      "Update from Bob",
    );
    expect(screen.getByTestId("notes-last-updated").textContent).toContain(
      "Bob",
    );
    expect(screen.getByTestId("revision-history").textContent).toContain("Bob");
    expect(screen.getByTestId("meeting-feedback").textContent).toContain(
      "Bob synchronized",
    );
  });

  it("shows newest revisions before older revisions", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("meeting-notes"), {
      target: { value: "A new revision for the meeting." },
    });
    fireEvent.click(screen.getByTestId("save-notes"));

    const revisions = within(
      screen.getByTestId("revision-history"),
    ).getAllByRole("article");

    expect(revisions[0].textContent).toContain("Revision 2");
    expect(revisions[1].textContent).toContain("Revision 1");
  });
});
