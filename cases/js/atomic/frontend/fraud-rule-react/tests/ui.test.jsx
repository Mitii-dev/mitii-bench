import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import {
  App,
  DEFAULT_RULES,
  SAMPLE_TRANSACTIONS,
  evaluateTransaction,
} from "../src/App.jsx";

describe("fraud rule evaluation", () => {
  it("triggers amount, velocity, and new-device rules", () => {
    const result = evaluateTransaction(SAMPLE_TRANSACTIONS[0], DEFAULT_RULES);

    expect(result.score).toBe(80);
    expect(result.riskLevel).toBe("High");
    expect(result.triggeredSignals.map((signal) => signal.ruleId)).toEqual([
      "high-amount",
      "velocity",
      "new-device",
    ]);
  });

  it("ignores disabled rules", () => {
    const rules = DEFAULT_RULES.map((rule) => ({
      ...rule,
      enabled: false,
    }));

    const result = evaluateTransaction(SAMPLE_TRANSACTIONS[0], rules);

    expect(result.score).toBe(0);
    expect(result.triggeredSignals).toHaveLength(0);
  });

  it("triggers international transactions outside the US", () => {
    const result = evaluateTransaction(SAMPLE_TRANSACTIONS[2], DEFAULT_RULES);

    expect(result.triggeredSignals.map((signal) => signal.ruleId)).toContain(
      "international",
    );
  });

  it("does not flag a US transaction as international", () => {
    const rules = DEFAULT_RULES.filter(
      (rule) => rule.type === "international",
    );

    expect(
      evaluateTransaction(SAMPLE_TRANSACTIONS[0], rules).triggeredSignals,
    ).toHaveLength(0);
  });

  it("respects the configured amount threshold", () => {
    const rules = DEFAULT_RULES.map((rule) =>
      rule.type === "amount" ? { ...rule, threshold: 3000 } : rule,
    );

    const result = evaluateTransaction(SAMPLE_TRANSACTIONS[0], rules);

    expect(result.triggeredSignals.map((signal) => signal.ruleId)).not.toContain(
      "high-amount",
    );
  });

  it("respects the configured velocity threshold", () => {
    const rules = DEFAULT_RULES.map((rule) =>
      rule.type === "velocity" ? { ...rule, threshold: 5 } : rule,
    );

    const result = evaluateTransaction(SAMPLE_TRANSACTIONS[0], rules);

    expect(result.triggeredSignals.map((signal) => signal.ruleId)).not.toContain(
      "velocity",
    );
  });

  it("provides an explanation and weight for every triggered signal", () => {
    const result = evaluateTransaction(SAMPLE_TRANSACTIONS[0], DEFAULT_RULES);

    result.triggeredSignals.forEach((signal) => {
      expect(signal.name).toBeTruthy();
      expect(signal.reason).toBeTruthy();
      expect(signal.weight).toBeGreaterThanOrEqual(0);
    });
  });

  it("caps the total risk score at 100", () => {
    const rules = DEFAULT_RULES.map((rule) => ({
      ...rule,
      weight: 100,
    }));

    expect(evaluateTransaction(SAMPLE_TRANSACTIONS[0], rules).score).toBe(100);
  });

  it("classifies scores using the risk bands", () => {
    const transaction = SAMPLE_TRANSACTIONS[0];

    const makeRules = (weight) =>
      DEFAULT_RULES.map((rule) => ({
        ...rule,
        enabled: rule.id === "high-amount",
        weight,
      }));

    expect(evaluateTransaction(transaction, makeRules(30)).riskLevel).toBe(
      "Medium",
    );
    expect(evaluateTransaction(transaction, makeRules(29)).riskLevel).toBe(
      "Low",
    );
  });

  it("returns zero risk when no enabled rule matches", () => {
    const rules = DEFAULT_RULES.map((rule) => ({
      ...rule,
      enabled: false,
    }));

    const result = evaluateTransaction(SAMPLE_TRANSACTIONS[1], rules);

    expect(result.score).toBe(0);
    expect(result.triggeredSignals).toEqual([]);
  });
});

describe("Fraud Detection Rule Simulator", () => {
  it("renders the transaction, rules, and evaluation", () => {
    render(<App />);

    expect(screen.getByTestId("fraud-rule-simulator")).toBeInTheDocument();
    expect(
      screen.getByRole("combobox", { name: "Transaction" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Detection rules")).toBeInTheDocument();
    expect(screen.getByText("Risk evaluation")).toBeInTheDocument();
  });

  it("displays the initial score and triggered signals", () => {
    render(<App />);

    expect(screen.getByTestId("risk-score").textContent).toContain("80");
    expect(screen.getByTestId("risk-level")).toHaveTextContent("High risk");

    expect(screen.getAllByText("High transaction amount").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Transaction velocity").length).toBeGreaterThan(0);
    expect(screen.getAllByText("New device").length).toBeGreaterThan(0);
  });

  it("updates evaluation when another transaction is selected", () => {
    render(<App />);

    fireEvent.change(screen.getByRole("combobox", { name: "Transaction" }), {
      target: { value: "TXN-1043" },
    });

    expect(screen.getByTestId("risk-score").textContent).toContain("0");
    expect(screen.getByTestId("risk-level")).toHaveTextContent("Low risk");
    expect(screen.getByText(/No risk signals triggered/i)).toBeInTheDocument();
  });

  it("updates the score when a rule is disabled", () => {
    render(<App />);

    fireEvent.click(
      screen.getByRole("checkbox", {
        name: "Enable High transaction amount",
      }),
    );

    expect(screen.getByTestId("risk-score").textContent).toContain("45");
    expect(screen.getByTestId("risk-level")).toHaveTextContent("Medium risk");
  });

  it("updates the score when the amount threshold changes", () => {
    render(<App />);

    fireEvent.change(screen.getByRole("spinbutton", {
      name: "Amount threshold",
    }), {
      target: { value: "3000" },
    });

    expect(screen.getByTestId("risk-score").textContent).toContain("45");
  });

  it("updates the score when a rule weight changes", () => {
    render(<App />);

    fireEvent.change(
      screen.getByRole("spinbutton", {
        name: "High transaction amount weight",
      }),
      { target: { value: "10" } },
    );

    expect(screen.getByTestId("risk-score").textContent).toContain("55");
  });

  it("updates the score when the velocity threshold changes", () => {
    render(<App />);

    fireEvent.change(screen.getByRole("spinbutton", {
      name: "Velocity threshold",
    }), {
      target: { value: "5" },
    });

    expect(screen.getByTestId("risk-score").textContent).toContain("55");
  });
});