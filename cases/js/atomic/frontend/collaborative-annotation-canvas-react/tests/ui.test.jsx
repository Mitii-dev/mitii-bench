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

describe("Shared Annotation Canvas", () => {
  it("renders the canvas, annotation layer, and initial annotations", () => {
    render(<App />);

    expect(screen.getByTestId("annotation-canvas")).toBeTruthy();
    expect(screen.getByTestId("annotation-layer")).toBeTruthy();
    expect(screen.getByTestId("annotation-annotation-1")).toBeTruthy();
    expect(screen.getByTestId("annotation-annotation-2")).toBeTruthy();
    expect(screen.getByTestId("selected-annotation").textContent).toContain(
      "annotation-1",
    );
  });

  it("adds a rectangle annotation as the active collaborator", () => {
    render(<App />);

    const layer = screen.getByTestId("annotation-layer");
    const initialCount = within(layer).getAllByRole("button").length;

    fireEvent.change(screen.getByTestId("collaborator-select"), {
      target: { value: "Bob" },
    });

    fireEvent.click(screen.getByTestId("tool-rectangle"));
    fireEvent.click(screen.getByTestId("annotation-canvas"), {
      clientX: 300,
      clientY: 150,
    });

    expect(within(layer).getAllByRole("button")).toHaveLength(initialCount + 1);
    expect(screen.getByTestId("selected-annotation").textContent).toContain(
      "rectangle · by Bob",
    );
    expect(screen.getByTestId("annotation-feedback").textContent).toContain(
      "Bob added a rectangle",
    );
  });

  it("adds an ellipse annotation", () => {
    render(<App />);

    const layer = screen.getByTestId("annotation-layer");
    const initialCount = within(layer).getAllByRole("button").length;

    fireEvent.click(screen.getByTestId("tool-ellipse"));
    fireEvent.click(screen.getByTestId("annotation-canvas"), {
      clientX: 350,
      clientY: 170,
    });

    expect(within(layer).getAllByRole("button")).toHaveLength(initialCount + 1);
    expect(screen.getByTestId("selected-annotation").textContent).toContain(
      "ellipse · by Alice",
    );
  });

  it("synchronizes selection when another collaborator selects an annotation", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("simulate-remote-selection"));

    expect(screen.getByTestId("selected-annotation").textContent).toContain(
      "annotation-2",
    );
    expect(screen.getByTestId("collaborator-presence").textContent).toContain(
      "Bob",
    );
  });

  it("allows selecting an annotation directly on the canvas", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("annotation-annotation-2"));

    expect(screen.getByTestId("selected-annotation").textContent).toContain(
      "annotation-2",
    );
    expect(screen.getByTestId("collaborator-presence").textContent).toContain(
      "Alice",
    );
  });

  it("adds a comment to the selected annotation", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("comment-input"), {
      target: { value: "Please verify this highlighted area." },
    });
    fireEvent.click(screen.getByTestId("add-comment"));

    expect(screen.getByTestId("comment-list").textContent).toContain(
      "Please verify this highlighted area.",
    );
    expect(screen.getByTestId("comment-list").textContent).toContain("Alice");
  });

  it("does not allow an empty comment", () => {
    render(<App />);

    expect(screen.getByTestId("add-comment").disabled).toBe(true);

    fireEvent.change(screen.getByTestId("comment-input"), {
      target: { value: "   " },
    });

    expect(screen.getByTestId("add-comment").disabled).toBe(true);
  });

  it("shows comments only for the currently selected annotation", () => {
    render(<App />);

    expect(screen.getByTestId("comment-list").textContent).toContain(
      "Review this area before approval.",
    );

    fireEvent.click(screen.getByTestId("annotation-annotation-2"));

    expect(screen.getByTestId("comment-list").textContent).not.toContain(
      "Review this area before approval.",
    );
    expect(screen.getByTestId("comment-list").textContent).toContain(
      "No comments for this annotation.",
    );
  });

  it("deletes the selected annotation and its associated comments", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("delete-annotation"));

    expect(screen.queryByTestId("annotation-annotation-1")).toBeNull();
    expect(screen.getByTestId("comment-list").textContent).toContain(
      "No comments for this annotation.",
    );
    expect(screen.getByTestId("selected-annotation").textContent).toContain(
      "annotation-2",
    );
  });
});
