import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { App } from "../src/App.jsx";

afterEach(cleanup);

function setup() {
  render(<App />);
}

function clickAction(name) {
  fireEvent.click(screen.getByRole("button", { name: new RegExp(name, "i") }));
}

function expectState(state) {
  expect(screen.getByText(new RegExp(`^${state}$`, "i"))).toBeInTheDocument();
}

function configureValidDeployment() {
  fireEvent.change(screen.getByLabelText(/service name/i), {
    target: { value: "Payments API" },
  });

  fireEvent.change(screen.getByLabelText(/image tag/i), {
    target: { value: "payments-1.0" },
  });

  fireEvent.change(screen.getByLabelText(/replica count/i), {
    target: { value: "3" },
  });
}

function validateAndQueue() {
  configureValidDeployment();
  clickAction("validate");
  expectState("validated");
  clickAction("queue");
  expectState("queued");
}

describe("Deployment Lifecycle state machine", () => {
  it("starts in draft", () => {
    setup();
    expectState("draft");
  });

  it("rejects validation when configuration is invalid", () => {
    setup();

    clickAction("validate");

    expectState("draft");
    expect(
      screen.getByText(/service name must contain at least 3 characters/i, {
        selector: "li",
      }),
    ).toBeInTheDocument();
  });

  it("rejects an event that is invalid for the current state", () => {
    setup();

    clickAction("start deploy");

    expectState("draft");
    expect(screen.getByText(/invalid-transition/i)).toBeInTheDocument();
  });

  it("validates configuration and follows the successful deployment path", () => {
    setup();

    validateAndQueue();

    clickAction("start deploy");
    expectState("deploying");

    clickAction("mark deployment successful");
    expectState("succeeded");
  });

  it("supports cancellation from draft, validated, and queued", () => {
    setup();
    clickAction("cancel");
    expectState("cancelled");

    clickAction("reset");
    expectState("draft");

    configureValidDeployment();
    clickAction("validate");
    expectState("validated");

    clickAction("cancel");
    expectState("cancelled");

    clickAction("reset");
    expectState("draft");

    validateAndQueue();
    clickAction("cancel");
    expectState("cancelled");
  });

  it("allows at most two retries after deployment failures", () => {
    setup();
    validateAndQueue();

    clickAction("start deploy");
    clickAction("mark deployment failed");
    expectState("failed");

    clickAction("retry");
    expectState("queued");

    clickAction("start deploy");
    clickAction("mark deployment failed");
    expectState("failed");

    clickAction("retry");
    expectState("queued");

    clickAction("start deploy");
    clickAction("mark deployment failed");
    expectState("failed");

    clickAction("retry");

    expectState("failed");
    expect(screen.getByRole("status")).toHaveTextContent(
      /maximum retry limit of 2/i,
    );
  });

  it("preserves chronological history after reset", () => {
    setup();
    validateAndQueue();

    clickAction("start deploy");
    clickAction("mark deployment successful");
    expectState("succeeded");

    clickAction("reset");
    expectState("draft");

    const history = screen.getByRole("list", {
      name: /deployment state history/i,
    });

    expect(history).toHaveTextContent(/VALIDATE/i);
    expect(history).toHaveTextContent(/QUEUE/i);
    expect(history).toHaveTextContent(/START_DEPLOY/i);
    expect(history).toHaveTextContent(/COMPLETE/i);
    expect(history).toHaveTextContent(/RESET/i);
  });

  it("keeps configuration controls unavailable outside draft", () => {
    setup();
    configureValidDeployment();
    clickAction("validate");

    expect(screen.getByLabelText(/service name/i)).toBeDisabled();
    expect(screen.getByLabelText(/image tag/i)).toBeDisabled();
    expect(screen.getByLabelText(/replica count/i)).toBeDisabled();
  });

  it("exposes state feedback through a live status region", () => {
    setup();

    expect(screen.getByRole("status")).toHaveAttribute("aria-live", "polite");

    configureValidDeployment();
    clickAction("validate");

    expectState("validated");
  });
});
