import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

function setup() {
  return render(<App />);
}

function selectOutcome(outcome) {
  fireEvent.change(screen.getByTestId("mutation-outcome"), {
    target: { value: outcome },
  });
}

function clickTicketAction(ticketId) {
  fireEvent.click(screen.getByTestId(`ticket-action-${ticketId}`));
}

function ticketStatus(ticketId) {
  return screen.getByTestId(`ticket-status-${ticketId}`).textContent;
}

function ticketRevision(ticketId) {
  return Number(screen.getByTestId(`ticket-revision-${ticketId}`).textContent);
}

async function advanceServer() {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(250);
  });
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.clearAllTimers();
  vi.useRealTimers();
});

describe("Optimistic Mutation Recovery", () => {
  it("renders the initial tickets and revisions", () => {
    setup();

    expect(screen.getByTestId("ticket-list")).toBeInTheDocument();

    expect(ticketStatus(1)).toBe("Open");
    expect(ticketStatus(2)).toBe("In Progress");
    expect(ticketStatus(3)).toBe("Closed");

    expect(ticketRevision(1)).toBe(1);
    expect(ticketRevision(2)).toBe(3);
    expect(ticketRevision(3)).toBe(2);
  });

  it("applies an optimistic update before the server responds", () => {
    setup();

    clickTicketAction(1);

    expect(ticketStatus(1)).toBe("Closed");
    expect(ticketRevision(1)).toBe(1);
    expect(screen.getByTestId("ticket-pending-1")).toBeInTheDocument();

    expect(screen.getByTestId("ticket-action-1")).toBeDisabled();
  });

  it("reconciles a successful response and increments the revision", async () => {
    setup();

    clickTicketAction(1);

    expect(ticketStatus(1)).toBe("Closed");
    expect(ticketRevision(1)).toBe(1);

    await advanceServer();

    expect(ticketStatus(1)).toBe("Closed");
    expect(ticketRevision(1)).toBe(2);
    expect(screen.queryByTestId("ticket-pending-1")).not.toBeInTheDocument();

    expect(screen.getByTestId("mutation-status")).toHaveTextContent(
      /saved successfully/i,
    );
  });

  it("rolls back the optimistic update after a server error", async () => {
    setup();
    selectOutcome("error");

    clickTicketAction(1);

    expect(ticketStatus(1)).toBe("Closed");

    await advanceServer();

    expect(ticketStatus(1)).toBe("Open");
    expect(ticketRevision(1)).toBe(1);

    expect(screen.queryByTestId("ticket-pending-1")).not.toBeInTheDocument();

    expect(screen.getByTestId("mutation-status")).toHaveTextContent(
      /error updating/i,
    );
  });

  it("reconciles a conflict using the authoritative server snapshot", async () => {
    setup();
    selectOutcome("conflict");

    clickTicketAction(1);

    expect(ticketStatus(1)).toBe("Closed");

    await advanceServer();

    expect(ticketStatus(1)).toBe("In Progress");
    expect(ticketRevision(1)).toBe(4);

    expect(screen.getByTestId("mutation-status")).toHaveTextContent(
      /conflict/i,
    );
    expect(screen.getByTestId("mutation-status")).toHaveTextContent(
      /authoritative server state restored/i,
    );
  });

  it("resets the outcome selector after starting a mutation", () => {
    setup();
    selectOutcome("error");

    clickTicketAction(1);

    expect(screen.getByTestId("mutation-outcome")).toHaveValue("success");
  });

  it("allows independent mutations on different tickets", async () => {
    setup();

    selectOutcome("error");
    clickTicketAction(1);

    selectOutcome("success");
    clickTicketAction(2);

    expect(ticketStatus(1)).toBe("Closed");
    expect(ticketStatus(2)).toBe("Closed");

    await advanceServer();

    expect(ticketStatus(1)).toBe("Open");
    expect(ticketRevision(1)).toBe(1);

    expect(ticketStatus(2)).toBe("Closed");
    expect(ticketRevision(2)).toBe(4);

    expect(screen.queryByTestId("ticket-pending-1")).not.toBeInTheDocument();
    expect(screen.queryByTestId("ticket-pending-2")).not.toBeInTheDocument();
  });

  it("does not allow duplicate mutations for the same ticket", async () => {
    setup();

    clickTicketAction(1);

    expect(screen.getByTestId("ticket-action-1")).toBeDisabled();

    clickTicketAction(1);

    expect(ticketStatus(1)).toBe("Closed");

    await advanceServer();

    expect(ticketStatus(1)).toBe("Closed");
    expect(ticketRevision(1)).toBe(2);
  });

  it("does not change unrelated tickets when one mutation fails", async () => {
    setup();
    selectOutcome("error");

    clickTicketAction(1);

    expect(ticketStatus(2)).toBe("In Progress");
    expect(ticketRevision(2)).toBe(3);

    await advanceServer();

    expect(ticketStatus(1)).toBe("Open");
    expect(ticketStatus(2)).toBe("In Progress");
    expect(ticketRevision(2)).toBe(3);
  });

  it("allows another mutation after a failed request", async () => {
    setup();
    selectOutcome("error");

    clickTicketAction(1);
    await advanceServer();

    expect(ticketStatus(1)).toBe("Open");

    clickTicketAction(1);

    expect(ticketStatus(1)).toBe("Closed");

    await advanceServer();

    expect(ticketStatus(1)).toBe("Closed");
    expect(ticketRevision(1)).toBe(2);
  });

  it("cleans up pending work when the component unmounts", () => {
    const view = setup();

    clickTicketAction(1);

    expect(screen.getByTestId("ticket-pending-1")).toBeInTheDocument();

    view.unmount();

    expect(vi.getTimerCount()).toBe(0);
  });

  it("uses the authoritative snapshot for each conflict ticket", async () => {
    setup();

    selectOutcome("conflict");
    clickTicketAction(2);

    expect(ticketStatus(2)).toBe("Closed");

    await advanceServer();

    expect(ticketStatus(2)).toBe("Open");
    expect(ticketRevision(2)).toBe(5);
  });
});
