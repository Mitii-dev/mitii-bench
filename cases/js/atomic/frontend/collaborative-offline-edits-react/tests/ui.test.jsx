import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { App } from "../src/App.jsx";

afterEach(() => {
  cleanup();
});

function goOffline() {
  fireEvent.click(screen.getByTestId("connection-toggle"));
}

function goOnline() {
  fireEvent.click(screen.getByTestId("connection-toggle"));
}

function editTitle(value) {
  fireEvent.change(screen.getByTestId("document-title"), {
    target: { value },
  });
}

function editBody(value) {
  fireEvent.change(screen.getByTestId("document-body"), {
    target: { value },
  });
}

describe("Offline Collaborative Editing", () => {
  it("queues local edits while offline without changing the remote document", () => {
    render(<App />);

    goOffline();
    editTitle("Offline title");
    editBody("Offline body");

    expect(screen.getByTestId("document-title").value).toBe("Offline title");
    expect(screen.getByTestId("document-body").value).toBe("Offline body");
    expect(screen.getByTestId("pending-edit-count").textContent).toContain("2");

    expect(screen.getByTestId("remote-document").textContent).toContain(
      "Architecture Notes",
    );
    expect(screen.getByTestId("remote-document").textContent).toContain(
      "Use REST for the public API.",
    );
    expect(screen.getByTestId("sync-button").disabled).toBe(true);
  });

  it("keeps only the latest queued value for repeated edits to one field", () => {
    render(<App />);

    goOffline();
    editTitle("First title");
    editTitle("Second title");
    editTitle("Final title");

    expect(screen.getByTestId("pending-edit-count").textContent).toContain("1");
    expect(screen.getByTestId("document-title").value).toBe("Final title");
  });

  it("automatically merges non-conflicting local and remote field changes", () => {
    render(<App />);

    goOffline();
    editTitle("Locally edited title");

    fireEvent.click(screen.getByTestId("remote-update"));

    expect(screen.getByTestId("remote-document").textContent).toContain(
      "Remote update: use GraphQL for the public API.",
    );

    goOnline();
    fireEvent.click(screen.getByTestId("sync-button"));

    expect(screen.getByTestId("remote-document").textContent).toContain(
      "Locally edited title",
    );
    expect(screen.getByTestId("remote-document").textContent).toContain(
      "Remote update: use GraphQL for the public API.",
    );
    expect(screen.getByTestId("document-title").value).toBe(
      "Locally edited title",
    );
    expect(screen.getByTestId("document-body").value).toBe(
      "Remote update: use GraphQL for the public API.",
    );
    expect(screen.getByTestId("pending-edit-count").textContent).toContain("0");
    expect(
      screen.getByTestId("unresolved-conflict-count").textContent,
    ).toContain("0");
  });

  it("creates a conflict when local and remote changes modify the same field", () => {
    render(<App />);

    goOffline();
    editBody("Local body version");

    fireEvent.click(screen.getByTestId("remote-update"));
    goOnline();
    fireEvent.click(screen.getByTestId("sync-button"));

    expect(screen.getByTestId("conflict-body")).toBeTruthy();
    expect(screen.getByTestId("conflict-body").textContent).toContain(
      "Local body version",
    );
    expect(screen.getByTestId("conflict-body").textContent).toContain(
      "Remote update: use GraphQL for the public API.",
    );
    expect(
      screen.getByTestId("unresolved-conflict-count").textContent,
    ).toContain("1");
  });

  it("allows the user to keep the local value when resolving a conflict", () => {
    render(<App />);

    goOffline();
    editBody("Local body version");
    fireEvent.click(screen.getByTestId("remote-update"));
    goOnline();
    fireEvent.click(screen.getByTestId("sync-button"));

    fireEvent.click(screen.getByTestId("keep-local-body"));

    expect(screen.getByTestId("document-body").value).toBe(
      "Local body version",
    );
    expect(screen.getByTestId("remote-document").textContent).toContain(
      "Local body version",
    );
    expect(screen.queryByTestId("conflict-body")).toBeNull();
    expect(
      screen.getByTestId("unresolved-conflict-count").textContent,
    ).toContain("0");
  });

  it("allows the user to accept the remote value when resolving a conflict", () => {
    render(<App />);

    goOffline();
    editBody("Local body version");
    fireEvent.click(screen.getByTestId("remote-update"));
    goOnline();
    fireEvent.click(screen.getByTestId("sync-button"));

    fireEvent.click(screen.getByTestId("accept-remote-body"));

    expect(screen.getByTestId("document-body").value).toBe(
      "Remote update: use GraphQL for the public API.",
    );
    expect(screen.queryByTestId("conflict-body")).toBeNull();
    expect(
      screen.getByTestId("unresolved-conflict-count").textContent,
    ).toContain("0");
  });

  it("does not synchronize while offline", () => {
    render(<App />);

    goOffline();
    editTitle("Queued title");

    const syncButton = screen.getByTestId("sync-button");
    expect(syncButton.disabled).toBe(true);

    fireEvent.click(syncButton);

    expect(screen.getByTestId("remote-document").textContent).toContain(
      "Architecture Notes",
    );
    expect(screen.getByTestId("pending-edit-count").textContent).toContain("1");
  });

  it("enables synchronization after reconnecting with pending edits", () => {
    render(<App />);

    goOffline();
    editTitle("Queued title");

    expect(screen.getByTestId("sync-button").disabled).toBe(true);

    goOnline();

    expect(screen.getByTestId("sync-button").disabled).toBe(false);

    fireEvent.click(screen.getByTestId("sync-button"));

    expect(screen.getByTestId("remote-document").textContent).toContain(
      "Queued title",
    );
    expect(screen.getByTestId("pending-edit-count").textContent).toContain("0");
  });
});
