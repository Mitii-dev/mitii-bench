import { afterEach, describe, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

afterEach(() => {
  cleanup();
});

describe("Expense Management", () => {
  it("renders the dashboard, claims, approval queue, audit, and reimbursements", () => {
    render(<App />);

    expect(screen.getByTestId("expense-dashboard")).toBeTruthy();
    expect(screen.getByTestId("claim-list").textContent).toContain("EXP-1001");
    expect(screen.getByTestId("approval-queue").textContent).toContain(
      "EXP-1001",
    );
    expect(screen.getByTestId("audit-history").textContent).toContain(
      "EXP-1003",
    );
    expect(screen.getByTestId("reimbursement-list").textContent).toContain(
      "EXP-1003",
    );
  });

  it("calculates tax, total, and USD equivalent using the selected currency", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("amount"), {
      target: { value: "1000" },
    });
    fireEvent.change(screen.getByTestId("tax-rate"), {
      target: { value: "18" },
    });
    fireEvent.change(screen.getByTestId("currency"), {
      target: { value: "INR" },
    });

    expect(screen.getByTestId("claim-tax").textContent).toContain("₹180.00");
    expect(screen.getByTestId("claim-total").textContent).toContain("₹1180.00");
    expect(screen.getByTestId("claim-usd-total").textContent).toContain(
      "$14.16",
    );
  });

  it("prevents submission when the category policy limit is exceeded", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("description"), {
      target: { value: "Expensive team meal" },
    });
    fireEvent.change(screen.getByTestId("amount"), {
      target: { value: "80" },
    });
    fireEvent.change(screen.getByTestId("tax-rate"), {
      target: { value: "0" },
    });

    expect(screen.getByTestId("policy-message").textContent).toContain(
      "Meals claims cannot exceed $75.00 USD.",
    );

    fireEvent.click(screen.getByTestId("submit-claim"));

    expect(screen.getByTestId("claim-list").textContent).not.toContain(
      "Expensive team meal",
    );
  });

  it("requires a receipt when the USD equivalent exceeds $75", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("description"), {
      target: { value: "International train ticket" },
    });
    fireEvent.change(screen.getByTestId("category"), {
      target: { value: "Travel" },
    });
    fireEvent.change(screen.getByTestId("currency"), {
      target: { value: "EUR" },
    });
    fireEvent.change(screen.getByTestId("amount"), {
      target: { value: "100" },
    });
    fireEvent.change(screen.getByTestId("tax-rate"), {
      target: { value: "0" },
    });

    expect(screen.getByTestId("policy-message").textContent).toContain(
      "A receipt is required",
    );

    fireEvent.click(screen.getByTestId("submit-claim"));

    expect(screen.getByTestId("claim-list").textContent).not.toContain(
      "International train ticket",
    );
  });

  it("submits a valid claim with its receipt and adds an audit entry", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("description"), {
      target: { value: "Hotel accommodation" },
    });
    fireEvent.change(screen.getByTestId("category"), {
      target: { value: "Lodging" },
    });
    fireEvent.change(screen.getByTestId("amount"), {
      target: { value: "100" },
    });
    fireEvent.change(screen.getByTestId("tax-rate"), {
      target: { value: "10" },
    });

    const file = new File(["receipt"], "hotel.pdf", {
      type: "application/pdf",
    });

    fireEvent.change(screen.getByTestId("receipt-file"), {
      target: { files: [file] },
    });

    fireEvent.click(screen.getByTestId("submit-claim"));

    expect(screen.getByTestId("claim-list").textContent).toContain(
      "Hotel accommodation",
    );
    expect(screen.getByTestId("claim-list").textContent).toContain("hotel.pdf");
    expect(screen.getByTestId("claim-list").textContent).toContain("EXP-1004");
    expect(screen.getByTestId("approval-queue").textContent).toContain(
      "Hotel accommodation",
    );
    expect(screen.getByTestId("audit-history").textContent).toContain(
      "Hotel accommodation",
    );
  });

  it("approves a submitted claim and records the approval", () => {
    render(<App />);

    const queue = screen.getByTestId("approval-queue");
    const claimRow = within(queue)
      .getByText(/EXP-1001/)
      .closest("div");

    expect(claimRow).toBeTruthy();

    fireEvent.click(within(queue).getAllByTestId("approve-claim")[0]);

    expect(screen.getByTestId("claim-list").textContent).toContain("Approved");
    expect(screen.getByTestId("approval-queue").textContent).not.toContain(
      "EXP-1001",
    );
    expect(screen.getByTestId("audit-history").textContent).toContain(
      "Approved",
    );
  });

  it("requires a rejection reason before rejecting a claim", () => {
    render(<App />);

    const queue = screen.getByTestId("approval-queue");
    fireEvent.click(within(queue).getAllByTestId("reject-claim")[0]);

    fireEvent.click(screen.getByTestId("confirm-rejection"));

    expect(screen.getByRole("alert").textContent).toContain(
      "A rejection reason is required.",
    );
    expect(screen.getByTestId("approval-queue").textContent).toContain(
      "EXP-1001",
    );
  });

  it("rejects a claim with a reason and records it in the audit history", () => {
    render(<App />);

    const queue = screen.getByTestId("approval-queue");
    fireEvent.click(within(queue).getAllByTestId("reject-claim")[0]);

    fireEvent.change(screen.getByTestId("rejection-reason"), {
      target: { value: "Receipt details are incomplete" },
    });
    fireEvent.click(screen.getByTestId("confirm-rejection"));

    expect(screen.getByTestId("claim-list").textContent).toContain("Rejected");
    expect(screen.getByTestId("claim-list").textContent).toContain(
      "Receipt details are incomplete",
    );
    expect(screen.getByTestId("approval-queue").textContent).not.toContain(
      "EXP-1001",
    );
    expect(screen.getByTestId("audit-history").textContent).toContain(
      "Receipt details are incomplete",
    );
  });

  it("marks an approved claim as reimbursed and records the action", () => {
    render(<App />);

    const reimbursementList = screen.getByTestId("reimbursement-list");
    expect(reimbursementList.textContent).toContain("EXP-1003");

    fireEvent.click(within(reimbursementList).getByTestId("mark-reimbursed"));

    expect(screen.getByTestId("claim-list").textContent).toContain(
      "Reimbursed",
    );
    expect(screen.getByTestId("reimbursement-list").textContent).toContain(
      "Reimbursed",
    );
    expect(screen.getByTestId("audit-history").textContent).toContain(
      "Reimbursement completed",
    );
    expect(
      within(screen.getByTestId("reimbursement-list")).queryByTestId(
        "mark-reimbursed",
      ),
    ).toBeNull();
  });

  it("does not allow a rejected claim to be reimbursed", () => {
    render(<App />);

    const queue = screen.getByTestId("approval-queue");
    fireEvent.click(within(queue).getAllByTestId("reject-claim")[0]);
    fireEvent.change(screen.getByTestId("rejection-reason"), {
      target: { value: "Duplicate expense" },
    });
    fireEvent.click(screen.getByTestId("confirm-rejection"));

    expect(screen.getByTestId("reimbursement-list").textContent).not.toContain(
      "EXP-1001",
    );
  });
});
