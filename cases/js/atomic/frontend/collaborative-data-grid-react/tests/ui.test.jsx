import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { App } from "../src/App.jsx";

afterEach(cleanup);

describe("Collaborative Data Grid", () => {
  it("renders the shared grid and collaborator controls", () => {
    render(<App />);

    expect(screen.getByTestId("data-grid")).toBeTruthy();
    expect(screen.getByTestId("active-collaborator").textContent).toBe("Alice");
    expect(screen.getByTestId("sync-status").textContent).toBe("Synchronized");
    expect(screen.getByTestId("grid-cell-row-1-name")).toBeTruthy();
  });

  it("applies a cell edit and increments its version", () => {
    render(<App />);

    const input = screen.getByRole("textbox", {
      name: "row-1 Name",
    });

    fireEvent.change(input, { target: { value: "Maya Chen Updated" } });
    fireEvent.click(screen.getAllByRole("button", { name: "Save" })[0]);

    expect(input.value).toBe("Maya Chen Updated");
    expect(screen.getByTestId("grid-cell-row-1-name").textContent).toContain(
      "v2",
    );
    expect(screen.getByTestId("edit-feedback").textContent).toContain(
      "Alice updated name",
    );
  });

  it("shows a conflict when a simulated remote edit is stale", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("simulate-remote-row-1-name"));

    expect(screen.getByTestId("cell-conflict-row-1-name")).toBeTruthy();
    expect(screen.getByTestId("sync-status").textContent).toBe(
      "Conflict detected",
    );
    expect(screen.getByTestId("edit-feedback").textContent).toContain(
      "Concurrent edit detected",
    );
  });

  it("resolves a conflict by keeping the attempted value", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("simulate-remote-row-1-name"));

    fireEvent.click(screen.getByTestId("resolve-local-row-1-name"));

    expect(screen.queryByTestId("cell-conflict-row-1-name")).toBeNull();

    expect(screen.getByRole("textbox", { name: "row-1 Name" }).value).toBe(
      "Maya Chen (Bob)",
    );

    expect(screen.getByTestId("sync-status").textContent).toBe("Synchronized");
  });

  it("resolves a conflict by keeping the current value", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("simulate-remote-row-1-name"));

    fireEvent.click(screen.getByTestId("resolve-remote-row-1-name"));

    expect(screen.queryByTestId("cell-conflict-row-1-name")).toBeNull();

    expect(screen.getByRole("textbox", { name: "row-1 Name" }).value).toBe(
      "Maya Chen",
    );

    expect(screen.getByTestId("sync-status").textContent).toBe("Synchronized");
  });

  it("allows switching the active collaborator", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("collaborator-select"), {
      target: { value: "Bob" },
    });

    expect(screen.getByTestId("active-collaborator").textContent).toBe("Bob");
  });
});
