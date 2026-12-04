import React from "react";
import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App, INITIAL_CONTRACTS } from "../src/App.jsx";

describe("Revenue Recognition Schedule Builder", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  const renderApp = () => {
    const user = userEvent.setup();
    render(<App />);
    return user;
  };

  it("renders the contract portfolio", () => {
    renderApp();

    expect(
      screen.getByRole("heading", { name: "Contract Portfolio" }),
    ).toBeInTheDocument();

    expect(INITIAL_CONTRACTS.length).toBeGreaterThanOrEqual(4);
  });

  it("renders the recognition schedule section", () => {
    renderApp();

    expect(
      screen.getByRole("heading", { name: "Recognition Schedule" }),
    ).toBeInTheDocument();
  });

  it("renders contract modification controls", () => {
    renderApp();

    expect(
      screen.getByRole("heading", { name: "Contract Modifications" }),
    ).toBeInTheDocument();

    expect(screen.getByLabelText(/treatment/i)).toBeInTheDocument();
  });

  it("renders cancellation controls", () => {
    renderApp();

    expect(
      screen.getByRole("heading", { name: "Cancellation" }),
    ).toBeInTheDocument();
  });

  it("renders recognized and unrecognized revenue summaries", () => {
    renderApp();

    expect(screen.getAllByText(/^Recognized Revenue$/i).length).toBeGreaterThan(
      0,
    );

    expect(
      screen.getAllByText(/^Unrecognized Revenue$/i).length,
    ).toBeGreaterThan(0);
  });

  it("renders the audit log", () => {
    renderApp();

    expect(
      screen.getByRole("heading", { name: "Audit Log" }),
    ).toBeInTheDocument();
  });

  it("provides a reset action", () => {
    renderApp();

    expect(
      screen.getByRole("button", { name: /reset demo/i }),
    ).toBeInTheDocument();
  });

  it("renders the initial contract data", () => {
    renderApp();

    for (const contract of INITIAL_CONTRACTS) {
      expect(
        screen.getAllByText(new RegExp(contract.reference, "i")).length,
      ).toBeGreaterThan(0);
    }
  });

  it("has unique contract IDs in the initial data", () => {
    const contractIds = INITIAL_CONTRACTS.map((contract) => contract.id);

    expect(contractIds).toHaveLength(4);
    expect(new Set(contractIds).size).toBe(contractIds.length);
  });
});
