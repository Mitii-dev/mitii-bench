import { describe, it, expect } from "vitest";
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

describe("Collaborative Presence Layer", () => {
  it("renders participants and their connection states", async () => {
    render(<App />);

    expect(screen.getByTestId("presence-layer")).toBeTruthy();
    expect(screen.getByTestId("participant-list")).toBeTruthy();
    expect(screen.getByTestId("participant-local")).toBeTruthy();
    expect(screen.getByTestId("participant-maya")).toBeTruthy();
    expect(screen.getByTestId("participant-noah")).toBeTruthy();

    expect(screen.getByTestId("connection-status-local").textContent).toContain(
      "connected",
    );
    expect(screen.getByTestId("connection-status-maya").textContent).toContain(
      "connected",
    );
    expect(screen.getByTestId("connection-status-noah").textContent).toContain(
      "reconnecting",
    );

    await waitFor(() => {
      expect(screen.queryByTestId("participant-ava")).toBeNull();
    });
  });

  it("shows cursors only for connected participants", () => {
    render(<App />);

    expect(screen.getByTestId("cursor-local")).toBeTruthy();
    expect(screen.getByTestId("cursor-maya")).toBeTruthy();
    expect(screen.queryByTestId("cursor-noah")).toBeNull();
  });

  it("updates the local cursor when the pointer moves over the workspace", () => {
    render(<App />);

    const workspace = screen.getByTestId("workspace");

    fireEvent.mouseMove(workspace, {
      clientX: 300,
      clientY: 120,
    });

    const cursor = screen.getByTestId("cursor-local");

    expect(cursor.style.left).toBe("50%");
    expect(cursor.style.top).toBe("37.5%");
  });

  it("updates and clears the local active selection", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("workspace-node-api"));

    expect(screen.getByTestId("selection-local").textContent).toContain(
      "API Gateway",
    );
    expect(
      screen.getByTestId("workspace-node-api").getAttribute("aria-pressed"),
    ).toBe("true");

    fireEvent.click(screen.getByTestId("workspace-node-database"));

    expect(screen.getByTestId("selection-local").textContent).toContain(
      "Database",
    );
    expect(
      screen.getByTestId("workspace-node-api").getAttribute("aria-pressed"),
    ).toBe("false");

    fireEvent.click(screen.getByTestId("clear-selection"));

    expect(screen.getByTestId("selection-local").textContent).toContain(
      "No active selection",
    );
  });

  it("cycles the local connection state and hides its cursor when disconnected", () => {
    render(<App />);

    const toggle = screen.getByTestId("connection-toggle");

    fireEvent.click(toggle);

    expect(screen.getByTestId("connection-status-local").textContent).toContain(
      "reconnecting",
    );

    fireEvent.click(toggle);

    expect(screen.getByTestId("connection-status-local").textContent).toContain(
      "disconnected",
    );
    expect(screen.queryByTestId("cursor-local")).toBeNull();

    fireEvent.click(toggle);

    expect(screen.getByTestId("connection-status-local").textContent).toContain(
      "connected",
    );
    expect(screen.getByTestId("cursor-local")).toBeTruthy();
  });

  it("keeps the local participant even when its presence timestamp is stale", async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.queryByTestId("participant-ava")).toBeNull();
    });

    expect(screen.getByTestId("participant-local")).toBeTruthy();
  });
});
