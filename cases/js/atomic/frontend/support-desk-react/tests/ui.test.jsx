import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

describe("Support Desk", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it("renders the support desk and seeded tickets", () => {
    render(<App />);

    expect(screen.getByTestId("support-desk")).toBeInTheDocument();
    expect(screen.getByTestId("role-selector")).toHaveValue("Admin");
    expect(screen.getByTestId("ticket-list")).toBeInTheDocument();
    const ticketList = screen.getByTestId("ticket-list");

    expect(within(ticketList).getByText("SUP-1042")).toBeInTheDocument();
    expect(within(ticketList).getByText("SUP-1041")).toBeInTheDocument();
    expect(screen.getByText("SUP-1041")).toBeInTheDocument();
    expect(screen.getByTestId("active-ticket")).toBeInTheDocument();
  });

  it("allows a user to create a ticket", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("new-ticket-toggle"));
    await user.type(
      screen.getByTestId("ticket-title"),
      "Cannot update profile",
    );
    await user.type(
      screen.getByTestId("ticket-description"),
      "The profile save action returns an error.",
    );
    await user.selectOptions(screen.getByTestId("ticket-priority"), "High");
    await user.click(screen.getByTestId("create-ticket"));

    expect(
      within(screen.getByTestId("ticket-list")).getByText("SUP-1043"),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Cannot update profile").length).toBeGreaterThan(
      0,
    );
    expect(
      screen.getByText("The profile save action returns an error."),
    ).toBeInTheDocument();
  });

  it("validates required fields when creating a ticket", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("new-ticket-toggle"));
    await user.click(screen.getByTestId("create-ticket"));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Enter both a subject and a description.",
    );
    expect(screen.getByTestId("ticket-form")).toBeInTheDocument();
  });

  it("allows Customers to create tickets and add comments", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(screen.getByTestId("role-selector"), "Customer");

    await user.click(screen.getByTestId("new-ticket-toggle"));
    await user.type(screen.getByTestId("ticket-title"), "Customer request");
    await user.type(
      screen.getByTestId("ticket-description"),
      "Please review this request.",
    );
    await user.click(screen.getByTestId("create-ticket"));

    await user.type(
      screen.getByTestId("comment-input"),
      "Here is additional information.",
    );
    await user.click(screen.getByTestId("send-comment"));

    expect(
      screen.getByText("Here is additional information."),
    ).toBeInTheDocument();
  });

  it("prevents Customers from assigning tickets or changing priority and status", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(screen.getByTestId("role-selector"), "Customer");

    expect(screen.getByTestId("ticket-assignee")).toBeDisabled();
    expect(screen.getByTestId("ticket-priority-control")).toBeDisabled();
    expect(screen.getByTestId("ticket-status")).toBeDisabled();
  });

  it("allows Agents to assign tickets and records the activity", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(screen.getByTestId("role-selector"), "Agent");
    await user.selectOptions(
      screen.getByTestId("ticket-assignee"),
      "Jamie Lee",
    );

    expect(screen.getByTestId("ticket-assignee")).toHaveValue("Jamie Lee");
    expect(screen.getByTestId("activity-timeline")).toHaveTextContent(
      "assigned ticket to Jamie Lee",
    );
  });

  it("allows Agents and Admins to change priority", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(
      screen.getByTestId("ticket-priority-control"),
      "Urgent",
    );

    expect(screen.getByTestId("ticket-priority-control")).toHaveValue("Urgent");
    expect(screen.getByTestId("activity-timeline")).toHaveTextContent(
      "changed priority to Urgent",
    );
  });

  it("allows authorized users to change ticket status", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(screen.getByTestId("ticket-status"), "Resolved");

    expect(screen.getByTestId("ticket-status")).toHaveValue("Resolved");
    expect(screen.getByTestId("activity-timeline")).toHaveTextContent(
      "changed status to Resolved",
    );
  });

  it("adds comments to the selected ticket and records the activity", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(
      screen.getByTestId("comment-input"),
      "I have reproduced the issue.",
    );
    await user.click(screen.getByTestId("send-comment"));

    expect(screen.getByTestId("comment-list")).toHaveTextContent(
      "I have reproduced the issue.",
    );
    expect(screen.getByTestId("activity-timeline")).toHaveTextContent(
      "added a comment",
    );
  });

  it("does not submit an empty comment", () => {
    render(<App />);

    expect(screen.getByTestId("send-comment")).toBeDisabled();
  });

  it("accepts ticket attachments and displays their metadata", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("new-ticket-toggle"));
    await user.type(screen.getByTestId("ticket-title"), "Attachment review");
    await user.type(
      screen.getByTestId("ticket-description"),
      "Please review the attached file.",
    );

    const file = new File(["support evidence"], "evidence.txt", {
      type: "text/plain",
    });

    await user.upload(screen.getByTestId("ticket-attachment-input"), file);
    expect(screen.getByTestId("ticket-attachment-list")).toHaveTextContent(
      "evidence.txt",
    );

    await user.click(screen.getByTestId("create-ticket"));

    expect(screen.getByTestId("attachment-list")).toHaveTextContent(
      "evidence.txt",
    );
  });

  it("accepts comment attachments", async () => {
    const user = userEvent.setup();
    render(<App />);

    const file = new File(["log output"], "debug.log", {
      type: "text/plain",
    });

    await user.upload(screen.getByTestId("comment-attachment-input"), file);
    await user.type(
      screen.getByTestId("comment-input"),
      "I have attached the debug log.",
    );
    await user.click(screen.getByTestId("send-comment"));

    expect(screen.getByTestId("comment-list")).toHaveTextContent(
      "I have attached the debug log.",
    );
    expect(screen.getByTestId("comment-list")).toHaveTextContent("debug.log");
  });

  it("filters tickets by status", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(screen.getByTestId("status-filter"), "Pending");

    const list = screen.getByTestId("ticket-list");
    expect(within(list).getByText("SUP-1041")).toBeInTheDocument();
    expect(within(list).queryByText("SUP-1042")).not.toBeInTheDocument();
  });

  it("combines status and priority filters", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(screen.getByTestId("status-filter"), "Pending");
    await user.selectOptions(screen.getByTestId("priority-filter"), "Urgent");

    const list = screen.getByTestId("ticket-list");
    expect(within(list).getByText("SUP-1041")).toBeInTheDocument();
    expect(within(list).queryByText("SUP-1042")).not.toBeInTheDocument();
    expect(within(list).queryByText("SUP-1040")).not.toBeInTheDocument();
  });

  it("searches tickets by requester and supports clearing filters", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByTestId("ticket-search"), "Casey Brown");

    const list = screen.getByTestId("ticket-list");
    expect(within(list).getByText("SUP-1040")).toBeInTheDocument();
    expect(within(list).queryByText("SUP-1042")).not.toBeInTheDocument();

    await user.click(screen.getByTestId("clear-filters"));

    expect(screen.getByTestId("ticket-search")).toHaveValue("");
    expect(within(list).getByText("SUP-1042")).toBeInTheDocument();
  });

  it("shows an empty state when no tickets match", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(
      screen.getByTestId("ticket-search"),
      "no-ticket-matches-this",
    );

    expect(screen.getByTestId("ticket-list")).toHaveTextContent(
      "No tickets match your filters.",
    );
  });

  it("marks notifications as read and updates the unread count", async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByTestId("notification-count")).toHaveTextContent(
      "2 unread",
    );

    await user.click(screen.getByTestId("mark-notifications-read"));

    expect(screen.getByTestId("notification-count")).toHaveTextContent(
      "0 unread",
    );
    expect(screen.getByTestId("mark-notifications-read")).toBeDisabled();
  });

  it("persists ticket changes across application remounts", async () => {
    const user = userEvent.setup();
    const firstRender = render(<App />);

    await user.type(
      screen.getByTestId("comment-input"),
      "Persist this support update.",
    );
    await user.click(screen.getByTestId("send-comment"));

    await waitFor(() => {
      expect(localStorage.getItem("mitii-support-desk-v1")).toContain(
        "Persist this support update.",
      );
    });

    firstRender.unmount();
    render(<App />);

    expect(screen.getByTestId("comment-list")).toHaveTextContent(
      "Persist this support update.",
    );
  });

  it("recovers from malformed persisted data", () => {
    localStorage.setItem("mitii-support-desk-v1", "{invalid-json");

    render(<App />);

    expect(screen.getByTestId("ticket-list")).toHaveTextContent("SUP-1042");
    expect(screen.getByTestId("active-ticket")).toBeInTheDocument();
  });
});
