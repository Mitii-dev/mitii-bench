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

function startCheckout(method = "visa") {
  render(<App />);

  if (method !== "visa") {
    fireEvent.click(screen.getByDisplayValue(method));
  }

  fireEvent.click(screen.getByRole("button", { name: "Continue to payment" }));

  expect(screen.getByTestId("authentication-dialog")).toBeInTheDocument();
}

function authenticate(code = "246810") {
  fireEvent.change(screen.getByLabelText("Verification code"), {
    target: { value: code },
  });
  fireEvent.click(screen.getByRole("button", { name: "Verify and pay" }));
}

async function finishPayment() {
  await act(async () => {
    vi.advanceTimersByTime(800);
  });
}

describe("Checkout and Payment", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it("renders the checkout sections and initial cart", () => {
    render(<App />);

    expect(screen.getByTestId("checkout-page")).toBeInTheDocument();
    expect(screen.getByTestId("cart-review")).toBeInTheDocument();
    expect(screen.getByTestId("inventory-status")).toBeInTheDocument();
    expect(screen.getByTestId("address-selection")).toBeInTheDocument();
    expect(screen.getByTestId("delivery-options")).toBeInTheDocument();
    expect(screen.getByTestId("payment-methods")).toBeInTheDocument();
    expect(screen.getByTestId("order-summary")).toBeInTheDocument();

    expect(screen.getByTestId("quantity-headphones")).toHaveTextContent("1");
    expect(screen.getByTestId("quantity-hub")).toHaveTextContent("2");
  });

  it("updates cart quantities and validates inventory", () => {
    render(<App />);

    fireEvent.click(
      screen.getByRole("button", {
        name: "Increase Wireless Headphones quantity",
      }),
    );

    expect(screen.getByTestId("quantity-headphones")).toHaveTextContent("2");

    fireEvent.click(screen.getByRole("button", { name: "Check availability" }));

    expect(screen.getByTestId("inventory-status")).toHaveTextContent(
      "All items are available.",
    );
  });

  it("applies SAVE10 and updates totals when the currency changes", () => {
    render(<App />);

    fireEvent.change(screen.getByLabelText("Discount code"), {
      target: { value: "save10" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));

    expect(
      screen.getByText("SAVE10 applied — 10% off merchandise."),
    ).toBeInTheDocument();

    expect(screen.getByTestId("order-summary")).toHaveTextContent("−$31.95");
    fireEvent.change(screen.getByTestId("currency-selector"), {
      target: { value: "INR" },
    });

    expect(screen.getByTestId("order-summary")).toHaveTextContent("₹");
  });

  it("rejects invalid discount codes", () => {
    render(<App />);

    fireEvent.change(screen.getByLabelText("Discount code"), {
      target: { value: "INVALID" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));

    expect(
      screen.getByText("That discount code is not valid."),
    ).toBeInTheDocument();
  });

  it("requires authentication and completes a successful payment", async () => {
    startCheckout();

    authenticate("111111");

    expect(screen.getByRole("alert")).toHaveTextContent("Verification failed.");
    expect(screen.getByTestId("authentication-dialog")).toBeInTheDocument();

    authenticate();

    expect(
      screen.queryByTestId("authentication-dialog"),
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("payment-status")).toHaveTextContent(
      "Processing",
    );

    await finishPayment();

    expect(screen.getByTestId("payment-status")).toHaveTextContent("Paid");
    expect(screen.getByTestId("order-receipt")).toBeInTheDocument();
    expect(screen.getByTestId("order-receipt")).toHaveTextContent("ORD-1001");
    expect(
      screen.getByRole("button", { name: "Order completed" }),
    ).toBeDisabled();
  });

  it("recovers from a failed payment through retry", async () => {
    startCheckout("mastercard");
    authenticate();

    await finishPayment();

    expect(screen.getByTestId("payment-status")).toHaveTextContent("Failed");
    expect(screen.queryByTestId("order-receipt")).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId("retry-payment"));

    expect(screen.getByTestId("payment-status")).toHaveTextContent(
      "Processing",
    );

    await finishPayment();

    expect(screen.getByTestId("payment-status")).toHaveTextContent("Paid");
    expect(screen.getByTestId("order-receipt")).toBeInTheDocument();
    expect(screen.getByTestId("order-receipt")).toHaveTextContent(
      "Mastercard ending in 0002",
    );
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

    expect(
      screen.getByText("Enter exactly four numeric digits."),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Last four digits"), {
      target: { value: "9876" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Save payment method" }),
    );

    expect(screen.getByTestId("payment-methods")).toHaveTextContent("Card");
    expect(screen.getByTestId("payment-methods")).toHaveTextContent("9876");
  });

  it("does not allow removing the final saved payment method", () => {
    render(<App />);

    fireEvent.click(
      screen.getByRole("button", {
        name: "Remove Mastercard ending 0002",
      }),
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "Remove Visa ending 4242",
      }),
    );

    expect(screen.getByTestId("payment-methods")).toHaveTextContent("4242");
    expect(
      screen.getByRole("button", { name: "Remove Visa ending 4242" }),
    ).toBeDisabled();
  });

  it("allows the customer to change address and delivery", () => {
    render(<App />);

    fireEvent.click(screen.getByLabelText(/Office/));
    fireEvent.click(screen.getByLabelText(/Express delivery/));

    expect(screen.getByLabelText(/Office/)).toBeChecked();
    expect(screen.getByLabelText(/Express delivery/)).toBeChecked();
    expect(screen.getByTestId("order-summary")).toHaveTextContent("$14.99");
  });
});
