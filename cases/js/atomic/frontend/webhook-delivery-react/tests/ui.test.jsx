import { describe, expect, it } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

describe("Webhook Delivery Inspector", () => {
  it("renders events and initial delivery information", () => {
    render(<App />);

    expect(
      screen.getByTestId("webhook-delivery-inspector"),
    ).toBeInTheDocument();

    expect(screen.getAllByTestId("webhook-event")).toHaveLength(3);
    expect(screen.getByTestId("delivery-attempts")).toBeInTheDocument();
    expect(screen.getByTestId("signature-status")).toHaveTextContent(
      "verified",
    );
  });

  it("displays delivery attempts for the selected event", async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getAllByTestId("delivery-attempt")).toHaveLength(2);

    await user.click(screen.getAllByTestId("webhook-event")[0]);

    expect(screen.getAllByTestId("delivery-attempt")).toHaveLength(1);
    expect(screen.getAllByText("payment.succeeded").length).toBeGreaterThan(0);
  });

  it("retries failed deliveries and records a new attempt", async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getAllByTestId("delivery-attempt")).toHaveLength(2);

    await user.click(screen.getByTestId("retry-delivery"));

    expect(screen.getByTestId("retry-delivery")).toBeDisabled();
    expect(screen.getByTestId("replay-payload")).toBeDisabled();

    await waitFor(() => {
      expect(screen.getAllByTestId("delivery-attempt")).toHaveLength(3);
    });

    expect(screen.getByTestId("action-feedback")).toHaveTextContent(
      /retry completed successfully/i,
    );

    expect(screen.getByTestId("retry-delivery")).toBeDisabled();
  });

  it("replays the original payload without modifying it", async () => {
    const user = userEvent.setup();
    render(<App />);

    const payloadBefore = screen.getByTestId("webhook-payload").textContent;

    await user.click(screen.getByTestId("replay-payload"));

    await waitFor(() => {
      expect(screen.getAllByTestId("delivery-attempt")).toHaveLength(3);
    });

    expect(screen.getByTestId("webhook-payload").textContent).toBe(
      payloadBefore,
    );

    expect(screen.getByTestId("action-feedback")).toHaveTextContent(
      /replay completed successfully/i,
    );
  });

  it("displays invalid signature status independently of delivery status", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getAllByTestId("webhook-event")[2]);

    expect(screen.getByTestId("signature-status")).toHaveTextContent("invalid");

    expect(screen.getByTestId("delivery-attempts")).toHaveTextContent(
      "No delivery attempts available.",
    );
  });

  it("disables retry for successfully delivered events", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getAllByTestId("webhook-event")[0]);

    expect(screen.getByTestId("retry-delivery")).toBeDisabled();
  });
});
