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

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

beforeEach(() => {
  vi.useFakeTimers();
});

async function completePayment() {
  await act(async () => {
    vi.advanceTimersByTime(800);
  });
}

describe("Subscription Billing", () => {
  it("renders the subscription dashboard and initial billing details", () => {
    render(<App />);

    expect(screen.getByTestId("subscription-dashboard")).toBeInTheDocument();
    expect(screen.getByTestId("current-plan")).toHaveTextContent("Pro");
    expect(screen.getByTestId("current-plan")).toHaveTextContent("$120.00");
    expect(screen.getByTestId("plan-selection")).toBeInTheDocument();
    expect(screen.getByTestId("seat-allocation")).toBeInTheDocument();
    expect(screen.getByTestId("renewal-summary")).toHaveTextContent(
      "December 31, 2026",
    );
    expect(screen.getByTestId("invoice-list")).toHaveTextContent(
      "INV-2026-002",
    );
  });

  it("validates seat allocation against the selected plan limit", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("radio", { name: /Starter/ }));
    fireEvent.click(
      screen.getByRole("button", { name: "Preview subscription change" }),
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Starter supports a maximum of 3 seats.",
    );
    expect(screen.queryByTestId("proration-preview")).not.toBeInTheDocument();
  });

  it("previews and applies an upgrade with a proration invoice", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("radio", { name: /Business/ }));
    fireEvent.click(
      screen.getByRole("button", { name: "Preview subscription change" }),
    );

    expect(screen.getByTestId("proration-preview")).toHaveTextContent("$37.50");
    expect(screen.getByTestId("proration-preview")).toHaveTextContent(
      "$195.00",
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Confirm subscription change" }),
    );

    expect(screen.getByTestId("current-plan")).toHaveTextContent("Business");
    expect(screen.getByTestId("current-plan")).toHaveTextContent("$195.00");
    expect(screen.getByTestId("invoice-list")).toHaveTextContent(
      "INV-2026-003",
    );
    expect(screen.getByTestId("invoice-list")).toHaveTextContent("$37.50");
  });

  it("applies a downgrade credit to the next renewal", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("radio", { name: /Starter/ }));
    fireEvent.change(screen.getByLabelText("Allocated seats"), {
      target: { value: "3" },
    });

    fireEvent.click(
      screen.getByRole("button", { name: "Preview subscription change" }),
    );

    expect(screen.getByTestId("proration-preview")).toHaveTextContent(
      "$-18.00",
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Confirm subscription change" }),
    );

    expect(screen.getByTestId("current-plan")).toHaveTextContent("Starter");
    expect(screen.getByTestId("current-plan")).toHaveTextContent("$36.00");
    expect(screen.getByTestId("renewal-summary")).toHaveTextContent("$18.00");
  });

  it("processes a successful invoice payment", async () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Pay invoice" }));

    expect(screen.getByTestId("payment-status")).toHaveTextContent(
      "Processing",
    );
    expect(screen.getByTestId("invoice-list")).toHaveTextContent("Processing");

    await completePayment();

    expect(screen.getByTestId("payment-status")).toHaveTextContent("Paid");
    expect(screen.getByTestId("invoice-list")).toHaveTextContent("Paid");
    expect(screen.getByTestId("invoice-list")).not.toHaveTextContent(
      "Payment failed",
    );
  });

  it("recovers from a failed payment through retry", async () => {
    render(<App />);

    fireEvent.click(
      screen.getByRole("radio", { name: "Mastercard ending in 0002" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Pay invoice" }));

    await completePayment();

    expect(screen.getByTestId("payment-status")).toHaveTextContent("Failed");
    expect(screen.getByTestId("invoice-list")).toHaveTextContent(
      "Payment failed",
    );

    fireEvent.click(screen.getByTestId("retry-payment"));

    expect(screen.getByTestId("payment-status")).toHaveTextContent(
      "Processing",
    );

    await completePayment();

    expect(screen.getByTestId("payment-status")).toHaveTextContent("Paid");
    expect(screen.getByTestId("invoice-list")).toHaveTextContent("Paid");
  });

  it("adds a payment method and validates its last four digits", () => {
    render(<App />);

    fireEvent.click(
      screen.getByRole("button", { name: "＋ Add payment method" }),
    );

    fireEvent.change(screen.getByLabelText("Last four digits"), {
      target: { value: "12" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Save payment method" }),
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Enter exactly four numeric digits.",
    );

    fireEvent.change(screen.getByLabelText("Last four digits"), {
      target: { value: "9876" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Save payment method" }),
    );

    expect(screen.getByTestId("payment-methods")).toHaveTextContent("9876");
  });

  it("does not allow removal of the final payment method", () => {
    render(<App />);

    fireEvent.click(
      screen.getByRole("button", {
        name: "Remove Mastercard ending in 0002",
      }),
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: "Remove Visa ending in 4242",
      }),
    );

    expect(screen.getByTestId("payment-methods")).toHaveTextContent("4242");
    expect(
      screen.getByRole("button", {
        name: "Remove Visa ending in 4242",
      }),
    ).toBeDisabled();
  });

  it("requires cancellation confirmation and allows undoing cancellation", () => {
    render(<App />);

    fireEvent.click(
      screen.getByRole("button", { name: "Cancel subscription" }),
    );

    expect(screen.getByTestId("cancellation-dialog")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Confirm cancellation" }),
    );

    expect(screen.getByTestId("cancellation-section")).toHaveTextContent(
      "scheduled to end on December 31, 2026",
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Keep my subscription" }),
    );

    expect(
      screen.getByRole("button", { name: "Cancel subscription" }),
    ).toBeInTheDocument();
  });
});
