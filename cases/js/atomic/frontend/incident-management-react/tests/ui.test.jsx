import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { App } from "../src/App.jsx";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("Incident Management", () => {
  it("renders the incident console and its main sections", () => {
    render(<App />);

    expect(
      screen.getByTestId("incident-management-console"),
    ).toBeInTheDocument();
    expect(screen.getByTestId("incident-list")).toBeInTheDocument();
    expect(screen.getByTestId("incident-detail")).toBeInTheDocument();
    expect(screen.getByTestId("incident-timeline")).toBeInTheDocument();
    expect(screen.getByTestId("related-logs")).toBeInTheDocument();
    expect(screen.getByTestId("related-traces")).toBeInTheDocument();
    expect(screen.getByTestId("notification-list")).toBeInTheDocument();
  });

  it("displays seeded incidents with their severity and status", () => {
    render(<App />);

    const list = screen.getByTestId("incident-list");

    expect(within(list).getByText("INC-2401")).toBeInTheDocument();
    expect(
      within(list).getByText("Payment authorization failures"),
    ).toBeInTheDocument();
    expect(within(list).getByText("Critical")).toBeInTheDocument();
    expect(within(list).getByText("INC-2402")).toBeInTheDocument();
    expect(within(list).getByText("INC-2403")).toBeInTheDocument();
  });

  it("opens the incident creation form", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: /create incident/i }));

    expect(screen.getByTestId("incident-create-title")).toBeInTheDocument();
    expect(
      screen.getByTestId("incident-create-description"),
    ).toBeInTheDocument();
    expect(screen.getByTestId("incident-create-severity")).toBeInTheDocument();
    expect(screen.getByTestId("incident-create-service")).toBeInTheDocument();
    expect(screen.getByTestId("incident-create-owner")).toBeInTheDocument();
  });

  it("validates required incident creation fields", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: /create incident/i }));
    fireEvent.click(screen.getByTestId("create-incident-button"));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Title, description, and service are required.",
    );
  });

  it("creates an incident and selects it", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: /create incident/i }));

    fireEvent.change(screen.getByTestId("incident-create-title"), {
      target: { value: "Database connection exhaustion" },
    });
    fireEvent.change(screen.getByTestId("incident-create-description"), {
      target: { value: "Database connections are timing out." },
    });
    fireEvent.change(screen.getByTestId("incident-create-severity"), {
      target: { value: "Critical" },
    });
    fireEvent.change(screen.getByTestId("incident-create-service"), {
      target: { value: "database-service" },
    });

    fireEvent.click(screen.getByTestId("create-incident-button"));

    expect(screen.getByTestId("incident-detail")).toHaveTextContent(
      "Database connection exhaustion",
    );
    expect(screen.getByTestId("incident-detail")).toHaveTextContent(
      "database-service",
    );
    expect(screen.getByTestId("incident-status")).toHaveTextContent("Open");
    expect(screen.getByTestId("incident-timeline")).toHaveTextContent(
      "Incident created by Maya Chen",
    );
  });

  it("changes the incident owner and records the change", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("incident-owner"), {
      target: { value: "Jordan Lee" },
    });

    expect(screen.getByTestId("incident-owner")).toHaveValue("Jordan Lee");
    expect(screen.getByTestId("incident-timeline")).toHaveTextContent(
      "Owner changed from Maya Chen to Jordan Lee",
    );
    expect(screen.getByTestId("notification-list")).toHaveTextContent(
      "INC-2401 owner changed to Jordan Lee",
    );
  });

  it("assigns a responder and records the assignment", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("responder-select"), {
      target: { value: "Sam Rivera" },
    });
    fireEvent.click(screen.getByTestId("assign-responder-button"));

    expect(screen.getByTestId("responder-list")).toHaveTextContent(
      "Sam Rivera",
    );
    expect(screen.getByTestId("incident-timeline")).toHaveTextContent(
      "Sam Rivera assigned as responder",
    );
  });

  it("prevents assigning the same responder twice", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("responder-select"), {
      target: { value: "Alex Morgan" },
    });
    fireEvent.click(screen.getByTestId("assign-responder-button"));

    expect(
      screen.getByTestId("responder-list").querySelectorAll("span"),
    ).toHaveLength(2);

    expect(screen.getByTestId("responder-select")).not.toHaveDisplayValue(
      "Alex Morgan",
    );
  });

  it("removes an assigned responder and records the change", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Remove Alex Morgan" }));

    expect(screen.getByTestId("responder-list")).not.toHaveTextContent(
      "Alex Morgan",
    );
    expect(screen.getByTestId("incident-timeline")).toHaveTextContent(
      "Alex Morgan removed from responders",
    );
  });

  it("moves an incident through valid status transitions", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("transition-status-button"));

    expect(screen.getByTestId("incident-status")).toHaveTextContent(
      "Mitigated",
    );
    expect(screen.getByTestId("incident-timeline")).toHaveTextContent(
      "Status changed from Investigating to Mitigated",
    );

    fireEvent.click(screen.getByTestId("transition-status-button"));

    expect(screen.getByTestId("incident-status")).toHaveTextContent("Resolved");
    expect(screen.getByTestId("incident-timeline")).toHaveTextContent(
      "Status changed from Mitigated to Resolved",
    );
  });

  it("does not show a transition button for resolved incidents", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("transition-status-button"));
    fireEvent.click(screen.getByTestId("transition-status-button"));

    expect(
      screen.queryByTestId("transition-status-button"),
    ).not.toBeInTheDocument();
  });

  it("shows related logs and traces for the selected incident", () => {
    render(<App />);

    expect(screen.getByTestId("related-logs")).toHaveTextContent(
      "Authorization provider returned HTTP 503",
    );
    expect(screen.getByTestId("related-traces")).toHaveTextContent("trc-a921");

    fireEvent.click(screen.getByRole("button", { name: /INC-2402/i }));

    expect(screen.getByTestId("related-logs")).toHaveTextContent(
      "P95 request latency exceeded 1,500 ms",
    );
    expect(screen.getByTestId("related-traces")).toHaveTextContent("trc-b207");
    expect(screen.getByTestId("related-traces")).not.toHaveTextContent(
      "trc-a921",
    );
  });

  it("generates notifications and updates the unread count", () => {
    render(<App />);

    const notificationList = screen.getByTestId("notification-list");

    expect(screen.getByTestId("unread-notification-count")).toHaveTextContent(
      "2 unread",
    );

    fireEvent.change(screen.getByTestId("incident-owner"), {
      target: { value: "Jordan Lee" },
    });

    expect(notificationList).toHaveTextContent(
      "INC-2401 owner changed to Jordan Lee",
    );
    expect(screen.getByTestId("unread-notification-count")).toHaveTextContent(
      "3 unread",
    );
  });

  it("marks a notification as read without removing it", () => {
    render(<App />);

    const notificationList = screen.getByTestId("notification-list");
    const notification = within(notificationList).getByText(
      "INC-2401 assigned to Maya Chen",
    );

    const row = notification.parentElement.parentElement;
    fireEvent.click(within(row).getByRole("button", { name: "Mark read" }));

    expect(notificationList).toHaveTextContent(
      "INC-2401 assigned to Maya Chen",
    );
    expect(row).toHaveTextContent("Read");
    expect(screen.getByTestId("unread-notification-count")).toHaveTextContent(
      "1 unread",
    );
  });

  it("shows resolution review only after the incident is resolved", () => {
    render(<App />);

    expect(screen.queryByTestId("resolution-review")).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId("transition-status-button"));
    fireEvent.click(screen.getByTestId("transition-status-button"));

    expect(screen.getByTestId("resolution-review")).toBeInTheDocument();
    expect(screen.getByTestId("resolution-summary")).toBeInTheDocument();
    expect(screen.getByTestId("resolution-root-cause")).toBeInTheDocument();
    expect(
      screen.getByTestId("resolution-preventive-action"),
    ).toBeInTheDocument();
  });

  it("validates resolution review fields", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("transition-status-button"));
    fireEvent.click(screen.getByTestId("transition-status-button"));
    fireEvent.click(screen.getByTestId("submit-resolution-review"));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Complete all resolution review fields.",
    );
  });

  it("submits and displays a resolution review", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("transition-status-button"));
    fireEvent.click(screen.getByTestId("transition-status-button"));

    fireEvent.change(screen.getByTestId("resolution-summary"), {
      target: { value: "Payment authorization recovered." },
    });
    fireEvent.change(screen.getByTestId("resolution-root-cause"), {
      target: { value: "The upstream provider experienced an outage." },
    });
    fireEvent.change(screen.getByTestId("resolution-preventive-action"), {
      target: { value: "Add provider failover and alerting." },
    });

    fireEvent.click(screen.getByTestId("submit-resolution-review"));

    const savedReview = screen.getByTestId("saved-resolution-review");

    expect(savedReview).toHaveTextContent("Review submitted");
    expect(savedReview).toHaveTextContent("Payment authorization recovered.");
    expect(savedReview).toHaveTextContent(
      "The upstream provider experienced an outage.",
    );
    expect(savedReview).toHaveTextContent(
      "Add provider failover and alerting.",
    );
    expect(
      screen.queryByTestId("submit-resolution-review"),
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("incident-timeline")).toHaveTextContent(
      "Resolution review submitted",
    );
  });
});
