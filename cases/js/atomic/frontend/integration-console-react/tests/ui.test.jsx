import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

function connectIntegration() {
  fireEvent.change(screen.getByTestId("api-key"), {
    target: { value: "test-secret-key" },
  });
  fireEvent.click(screen.getByTestId("save-configuration"));
  fireEvent.click(screen.getByTestId("test-connection"));
}

describe("Integration Console", () => {
  beforeEach(() => {
    render(<App />);
  });

  afterEach(() => {
    cleanup();
  });

  it("renders all integration management sections", () => {
    expect(screen.getByTestId("integration-console")).toBeInTheDocument();
    expect(screen.getByTestId("request-tester")).toBeInTheDocument();
    expect(screen.getByTestId("webhook-subscriptions")).toBeInTheDocument();
    expect(screen.getByTestId("event-replay")).toBeInTheDocument();
    expect(screen.getByTestId("field-mapping")).toBeInTheDocument();
    expect(screen.getByTestId("sync-status")).toBeInTheDocument();
  });

  it("validates configuration before connecting", () => {
    fireEvent.click(screen.getByTestId("test-connection"));

    expect(screen.getByTestId("connection-status")).toHaveTextContent(
      "API key",
    );

    fireEvent.change(screen.getByTestId("base-url"), {
      target: { value: "not-a-url" },
    });
    fireEvent.change(screen.getByTestId("api-key"), {
      target: { value: "secret" },
    });
    fireEvent.click(screen.getByTestId("test-connection"));

    expect(screen.getByTestId("connection-status")).toHaveTextContent(
      "valid HTTP or HTTPS",
    );
  });

  it("connects with valid configuration and masks the API key by default", () => {
    expect(screen.getByTestId("api-key")).toHaveAttribute("type", "password");

    connectIntegration();

    expect(screen.getByTestId("connection-status")).toHaveTextContent(
      "Connection test succeeded",
    );

    fireEvent.click(screen.getByTestId("toggle-api-key"));
    expect(screen.getByTestId("api-key")).toHaveAttribute("type", "text");

    fireEvent.click(screen.getByTestId("toggle-api-key"));
    expect(screen.getByTestId("api-key")).toHaveAttribute("type", "password");
  });

  it("requires a connected integration before sending an API request", () => {
    fireEvent.click(screen.getByTestId("send-request"));

    expect(screen.getByTestId("request-result")).toHaveTextContent(
      "Connect the integration",
    );
  });

  it("sends a simulated GET request and displays the response", () => {
    connectIntegration();

    fireEvent.click(screen.getByTestId("send-request"));

    expect(screen.getByTestId("request-result")).toHaveTextContent(
      "200 Success",
    );
    expect(screen.getByTestId("request-result")).toHaveTextContent("cus-101");
  });

  it("rejects malformed JSON and absolute request URLs", () => {
    connectIntegration();

    fireEvent.change(screen.getByTestId("request-method"), {
      target: { value: "POST" },
    });
    fireEvent.change(screen.getByTestId("request-body"), {
      target: { value: "{invalid json" },
    });
    fireEvent.click(screen.getByTestId("send-request"));

    expect(screen.getByTestId("request-result")).toHaveTextContent(
      "valid JSON",
    );

    fireEvent.change(screen.getByTestId("request-path"), {
      target: { value: "https://example.com/customers" },
    });
    fireEvent.change(screen.getByTestId("request-body"), {
      target: { value: '{"name":"Jordan"}' },
    });
    fireEvent.click(screen.getByTestId("send-request"));

    expect(screen.getByTestId("request-result")).toHaveTextContent(
      "relative API path",
    );
  });

  it("creates a webhook subscription with selected event types", () => {
    fireEvent.change(screen.getByTestId("webhook-url"), {
      target: { value: "https://app.example.com/hooks" },
    });

    fireEvent.click(screen.getByTestId("subscribe-webhook"));

    expect(screen.getByTestId("webhook-list")).toHaveTextContent(
      "https://app.example.com/hooks",
    );
    expect(screen.getByTestId("webhook-list")).toHaveTextContent(
      "customer.created",
    );
    expect(screen.getByTestId("webhook-list")).toHaveTextContent("Active");
  });

  it("rejects invalid and duplicate webhook URLs", () => {
    fireEvent.change(screen.getByTestId("webhook-url"), {
      target: { value: "invalid-url" },
    });
    fireEvent.click(screen.getByTestId("subscribe-webhook"));

    expect(screen.getByTestId("webhook-subscriptions")).toHaveTextContent(
      "valid HTTP or HTTPS",
    );

    fireEvent.change(screen.getByTestId("webhook-url"), {
      target: { value: "https://app.example.com/hooks" },
    });
    fireEvent.click(screen.getByTestId("subscribe-webhook"));

    fireEvent.change(screen.getByTestId("webhook-url"), {
      target: { value: "https://app.example.com/hooks/" },
    });
    fireEvent.click(screen.getByTestId("subscribe-webhook"));

    expect(screen.getByTestId("webhook-subscriptions")).toHaveTextContent(
      "already subscribed",
    );
  });

  it("allows a webhook to be unsubscribed and removed", () => {
    fireEvent.change(screen.getByTestId("webhook-url"), {
      target: { value: "https://app.example.com/hooks" },
    });
    fireEvent.click(screen.getByTestId("subscribe-webhook"));

    const webhookList = screen.getByTestId("webhook-list");

    fireEvent.click(
      within(webhookList).getByRole("button", {
        name: "Unsubscribe",
      }),
    );

    expect(webhookList).toHaveTextContent("Inactive");

    fireEvent.click(
      within(webhookList).getByRole("button", {
        name: "Remove",
      }),
    );

    expect(webhookList).toHaveTextContent("No webhook subscriptions yet.");
  });

  it("replays a failed event and increments its attempt count once", () => {
    fireEvent.click(screen.getByRole("button", { name: "Replay evt-1001" }));

    const eventList = screen.getByTestId("event-list");
    const eventRow = within(eventList).getByText("evt-1001").closest("tr");

    expect(eventRow).toHaveTextContent("Succeeded");
    expect(eventRow).toHaveTextContent("2/3");
    expect(
      within(eventRow).getByRole("button", { name: "Replay evt-1001" }),
    ).toBeDisabled();
  });

  it("does not replay succeeded events or events at the retry limit", () => {
    const eventList = screen.getByTestId("event-list");

    const succeededRow = within(eventList).getByText("evt-1003").closest("tr");
    const exhaustedRow = within(eventList).getByText("evt-1002").closest("tr");

    expect(
      within(succeededRow).getByRole("button", {
        name: "Replay evt-1003",
      }),
    ).toBeDisabled();

    expect(
      within(exhaustedRow).getByRole("button", {
        name: "Replay evt-1002",
      }),
    ).toBeDisabled();

    expect(exhaustedRow).toHaveTextContent("3/3");
  });

  it("keeps a permanently failing event failed after replay", () => {
    const eventList = screen.getByTestId("event-list");
    const eventRow = within(eventList).getByText("evt-1002").closest("tr");

    expect(
      within(eventRow).getByRole("button", {
        name: "Replay evt-1002",
      }),
    ).toBeDisabled();

    expect(eventRow).toHaveTextContent("Failed");
    expect(eventRow).toHaveTextContent("3/3");
  });

  it("adds and removes field mappings", () => {
    fireEvent.change(screen.getByTestId("source-field"), {
      target: { value: "phone_number" },
    });
    fireEvent.change(screen.getByTestId("destination-field"), {
      target: { value: "phoneNumber" },
    });
    fireEvent.click(screen.getByTestId("add-mapping"));

    const mappingList = screen.getByTestId("mapping-list");

    expect(mappingList).toHaveTextContent("phone_number");
    expect(mappingList).toHaveTextContent("phoneNumber");

    fireEvent.click(
      within(mappingList).getByRole("button", {
        name: "Remove mapping phone_number",
      }),
    );

    expect(mappingList).not.toHaveTextContent("phone_number");
  });

  it("rejects empty and duplicate field mappings", () => {
    fireEvent.click(screen.getByTestId("add-mapping"));

    expect(screen.getByTestId("field-mapping")).toHaveTextContent(
      "Both source and destination fields are required",
    );

    fireEvent.change(screen.getByTestId("source-field"), {
      target: { value: "email" },
    });
    fireEvent.change(screen.getByTestId("destination-field"), {
      target: { value: "contactEmail" },
    });
    fireEvent.click(screen.getByTestId("add-mapping"));

    expect(screen.getByTestId("field-mapping")).toHaveTextContent(
      "already exists",
    );
  });

  it("requires a connected integration before synchronization", () => {
    fireEvent.click(screen.getByTestId("run-sync"));

    expect(screen.getByTestId("sync-status")).toHaveTextContent("Failed");
    expect(screen.getByTestId("sync-status")).toHaveTextContent(
      "Connect the integration",
    );
  });

  it("runs synchronization after a successful connection", () => {
    connectIntegration();
    fireEvent.click(screen.getByTestId("run-sync"));

    expect(screen.getByTestId("sync-status")).toHaveTextContent("Success");
    expect(screen.getByTestId("sync-status")).toHaveTextContent(
      "Synchronization completed successfully.",
    );
    expect(screen.getByTestId("sync-status")).not.toHaveTextContent("Never");
  });

  it("invalidates the connection when configuration changes", () => {
    connectIntegration();

    fireEvent.change(screen.getByTestId("integration-name"), {
      target: { value: "Updated Integration" },
    });

    expect(screen.getByTestId("connection-status")).toHaveTextContent(
      "Not configured",
    );

    fireEvent.click(screen.getByTestId("send-request"));

    expect(screen.getByTestId("request-result")).toHaveTextContent(
      "Connect the integration",
    );
  });
});
