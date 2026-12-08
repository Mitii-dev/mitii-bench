import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

describe("Document Approval Comparison", () => {
  it("renders document information and initial change counts", () => {
    render(<App />);

    expect(screen.getByTestId("document-approval-compare")).toBeInTheDocument();
    expect(screen.getByTestId("total-count")).toHaveTextContent("4");
    expect(screen.getByTestId("approved-count")).toHaveTextContent("0");
    expect(screen.getByTestId("unresolved-count")).toHaveTextContent("4");
    expect(screen.getAllByTestId("change-item")).toHaveLength(4);
  });

  it("requires a reviewer before approving a change", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getAllByTestId("approve-change")[0]);

    expect(screen.getByTestId("review-error")).toBeInTheDocument();
    expect(screen.getByTestId("approved-count")).toHaveTextContent("0");
  });

  it("approves a change and updates summary counts", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByTestId("reviewer-name"), "Alex Morgan");
    await user.click(screen.getAllByTestId("approve-change")[0]);

    expect(screen.getByTestId("approved-count")).toHaveTextContent("1");
    expect(screen.getByTestId("unresolved-count")).toHaveTextContent("3");

    expect(
      within(screen.getAllByTestId("change-item")[0]).getByTestId(
        "change-status",
      ),
    ).toHaveTextContent("Approved");

    expect(
      screen.getByText(/Last reviewed by Alex Morgan/),
    ).toBeInTheDocument();
  });

  it("requires a comment when requesting changes", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByTestId("reviewer-name"), "Alex Morgan");
    await user.click(screen.getAllByTestId("request-changes")[0]);

    expect(screen.getByTestId("review-error")).toBeInTheDocument();
    expect(screen.getByTestId("unresolved-count")).toHaveTextContent("4");
  });

  it("records a changes-requested decision and keeps it unresolved", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByTestId("reviewer-name"), "Alex Morgan");
    await user.type(
      screen.getAllByTestId("change-comment")[0],
      "Please clarify the revised payment terms.",
    );
    await user.click(screen.getAllByTestId("request-changes")[0]);

    expect(screen.getByTestId("unresolved-count")).toHaveTextContent("4");

    expect(
      within(screen.getAllByTestId("change-item")[0]).getByTestId(
        "change-status",
      ),
    ).toHaveTextContent("Changes requested");

    expect(
      screen.getByText(
        /Last reviewed by Alex Morgan — Please clarify the revised payment terms\./,
      ),
    ).toBeInTheDocument();
  });

  it("filters changes by approval status", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByTestId("reviewer-name"), "Alex Morgan");
    await user.click(screen.getAllByTestId("approve-change")[0]);

    await user.click(screen.getByTestId("filter-approved"));

    expect(screen.getAllByTestId("change-item")).toHaveLength(1);
    expect(screen.getByTestId("change-status")).toHaveTextContent("Approved");

    await user.click(screen.getByTestId("filter-pending"));

    expect(screen.getAllByTestId("change-item")).toHaveLength(3);
  });

  it("allows an existing decision to be revised", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByTestId("reviewer-name"), "Alex Morgan");
    await user.click(screen.getAllByTestId("approve-change")[0]);

    await user.click(screen.getByTestId("filter-all"));

    const firstItem = screen.getAllByTestId("change-item")[0];

    await user.type(
      within(firstItem).getByTestId("change-comment"),
      "Additional clarification required.",
    );

    await user.click(within(firstItem).getByTestId("request-changes"));

    expect(within(firstItem).getByTestId("change-status")).toHaveTextContent(
      "Changes requested",
    );

    expect(screen.getByTestId("approved-count")).toHaveTextContent("0");
    expect(screen.getByTestId("unresolved-count")).toHaveTextContent("4");
  });

  it("shows an empty state when no changes match a filter", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("filter-approved"));

    expect(screen.queryAllByTestId("change-item")).toHaveLength(0);
    expect(screen.getByRole("status")).toHaveTextContent(
      "No changes match this filter.",
    );
  });
});
