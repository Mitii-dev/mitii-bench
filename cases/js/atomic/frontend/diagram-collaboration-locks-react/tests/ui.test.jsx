import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { App } from "../src/App.jsx";

afterEach(() => {
  vi.useRealTimers();
});

function chooseCollaborator(name) {
  fireEvent.change(screen.getByLabelText("Active collaborator"), {
    target: { value: name },
  });
}

describe("Collaborative Diagram Locking", () => {
  it("renders the initial diagram elements as unlocked", () => {
    render(<App />);

    for (const name of [
      "API Gateway",
      "Authentication",
      "Database",
      "Notification Service",
    ]) {
      expect(screen.getByRole("heading", { name })).toBeTruthy();
    }

    expect(screen.getAllByText("Unlocked")).toHaveLength(4);
  });

  it("allows a collaborator to acquire an element lock", () => {
    render(<App />);

    fireEvent.click(screen.getAllByRole("button", { name: "Acquire lock" })[0]);

    expect(screen.getByText("Locked by Alice")).toBeTruthy();
    expect(screen.getByText(/^Expires in \d+ seconds$/)).toBeTruthy();
  });

  it("prevents another collaborator from acquiring an active lock", () => {
    render(<App />);

    fireEvent.click(screen.getAllByRole("button", { name: "Acquire lock" })[0]);

    chooseCollaborator("Bob");

    fireEvent.click(screen.getByRole("button", { name: "Attempt edit" }));

    expect(screen.getByRole("alert").textContent).toContain(
      "API Gateway is locked by Alice",
    );
    expect(screen.getByText("Locked by Alice")).toBeTruthy();
  });

  it("allows different collaborators to lock different elements", () => {
    render(<App />);

    fireEvent.click(screen.getAllByRole("button", { name: "Acquire lock" })[0]);

    chooseCollaborator("Bob");

    fireEvent.click(screen.getAllByRole("button", { name: "Acquire lock" })[0]);

    expect(screen.getByText("Locked by Alice")).toBeTruthy();
    expect(screen.getByText("Locked by Bob")).toBeTruthy();
  });

  it("allows only the lock owner to save an element change", () => {
    render(<App />);

    fireEvent.click(screen.getAllByRole("button", { name: "Acquire lock" })[0]);

    fireEvent.change(screen.getByLabelText("Edit API Gateway"), {
      target: { value: "Public API Gateway" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(
      screen.getByRole("heading", { name: "Public API Gateway" }),
    ).toBeTruthy();

    chooseCollaborator("Bob");

    expect(screen.getByLabelText("Edit Public API Gateway").disabled).toBe(
      true,
    );
  });

  it("does not allow a collaborator to release another person's lock", () => {
    render(<App />);

    fireEvent.click(screen.getAllByRole("button", { name: "Acquire lock" })[0]);

    chooseCollaborator("Bob");

    fireEvent.click(screen.getByRole("button", { name: "Attempt edit" }));

    expect(screen.getByRole("alert").textContent).toContain(
      "API Gateway is locked by Alice",
    );
    expect(screen.getByText("Locked by Alice")).toBeTruthy();
  });

  it("allows the owner to renew a lock lease", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));

    render(<App />);

    fireEvent.click(screen.getAllByRole("button", { name: "Acquire lock" })[0]);

    act(() => {
      vi.advanceTimersByTime(10_000);
    });

    fireEvent.click(screen.getByRole("button", { name: "Renew lock" }));

    expect(screen.getByText("Locked by Alice")).toBeTruthy();
    expect(screen.getByText(/Expires in 30 seconds/)).toBeTruthy();
  });

  it("releases a lock when its lease expires", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));

    render(<App />);

    fireEvent.click(screen.getAllByRole("button", { name: "Acquire lock" })[0]);

    act(() => {
      vi.advanceTimersByTime(30_200);
    });

    expect(screen.getAllByText("Unlocked")).toHaveLength(4);
    expect(
      screen.getAllByRole("button", { name: "Acquire lock" }),
    ).toHaveLength(4);
  });

  it("allows another collaborator to acquire an expired lock", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));

    render(<App />);

    fireEvent.click(screen.getAllByRole("button", { name: "Acquire lock" })[0]);

    act(() => {
      vi.advanceTimersByTime(30_200);
    });

    chooseCollaborator("Bob");

    fireEvent.click(screen.getAllByRole("button", { name: "Acquire lock" })[0]);

    expect(screen.getByText("Locked by Bob")).toBeTruthy();
  });

  it("allows the lock owner to release a lock immediately", () => {
    render(<App />);

    fireEvent.click(screen.getAllByRole("button", { name: "Acquire lock" })[0]);

    fireEvent.click(screen.getByRole("button", { name: "Release lock" }));

    expect(screen.getAllByText("Unlocked")).toHaveLength(4);
  });

  it("allows the user to dismiss a conflict warning", () => {
    render(<App />);

    fireEvent.click(screen.getAllByRole("button", { name: "Acquire lock" })[0]);

    chooseCollaborator("Charlie");

    fireEvent.click(screen.getByRole("button", { name: "Attempt edit" }));

    expect(screen.getByRole("alert")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Dismiss warning" }));

    expect(screen.queryByRole("alert")).toBeNull();
  });
});
