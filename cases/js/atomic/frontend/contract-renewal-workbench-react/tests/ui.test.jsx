import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import {
  App,
  analyzeContracts,
  INITIAL_AS_OF_DATE,
  MOCK_CONTRACTS,
} from "../src/App.jsx";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const sampleContracts = [
  {
    id: "active-window",
    name: "Active Renewal",
    vendor: "Acme Systems",
    owner: "IT",
    startDate: "2025-01-01",
    endDate: "2027-01-15",
    noticePeriodDays: 60,
    renewalWindowDays: 120,
    renewalTermMonths: 12,
    annualValueCents: 120000,
    autoRenew: false,
    approvalStatus: "pending",
  },
  {
    id: "notice-due",
    name: "Notice Due Contract",
    vendor: "Northwind",
    owner: "Legal",
    startDate: "2024-01-01",
    endDate: "2026-12-20",
    noticePeriodDays: 10,
    renewalWindowDays: 90,
    renewalTermMonths: 24,
    annualValueCents: 250000,
    autoRenew: true,
    approvalStatus: "approved",
  },
  {
    id: "expired",
    name: "Expired Contract",
    vendor: "Old Vendor",
    owner: "Finance",
    startDate: "2023-01-01",
    endDate: "2026-11-30",
    noticePeriodDays: 30,
    renewalWindowDays: 90,
    renewalTermMonths: 12,
    annualValueCents: 50000,
    autoRenew: false,
    approvalStatus: "rejected",
  },
];

describe("analyzeContracts", () => {
  it("calculates notice deadlines, renewal windows, and day counts", () => {
    const result = analyzeContracts(sampleContracts, "2026-12-04");
    const active = result.contracts.find((item) => item.id === "active-window");

    expect(active.noticeDeadline).toBe("2026-11-16");
    expect(active.renewalWindowStart).toBe("2026-09-17");
    expect(active.daysUntilExpiry).toBe(42);
    expect(active.daysUntilNotice).toBe(-18);
  });

  it("assigns lifecycle statuses using the specified precedence", () => {
    const result = analyzeContracts(sampleContracts, "2026-12-04");
    const statuses = Object.fromEntries(
      result.contracts.map((item) => [item.id, item.lifecycleStatus]),
    );

    expect(statuses["active-window"]).toBe("notice-overdue");
    expect(statuses["notice-due"]).toBe("notice-due");
    expect(statuses.expired).toBe("expired");
  });

  it("returns correct portfolio summary values", () => {
    const result = analyzeContracts(sampleContracts, "2026-12-04");

    expect(result.summary).toEqual({
      totalContracts: 3,
      activeContracts: 2,
      expiredContracts: 1,
      renewalWindowCount: 0,
      noticeDueCount: 1,
      noticeOverdueCount: 1,
      pendingApprovals: 1,
      totalAnnualValueCents: 420000,
    });
  });

  it("classifies a contract inside its renewal window", () => {
    const contract = {
      ...sampleContracts[0],
      id: "window-only",
      endDate: "2027-02-28",
      noticePeriodDays: 30,
      renewalWindowDays: 120,
    };

    const result = analyzeContracts([contract], "2026-12-04");

    expect(result.contracts[0].lifecycleStatus).toBe("renewal-window");
  });

  it("classifies a notice deadline on the reference date as notice due", () => {
    const contract = {
      ...sampleContracts[0],
      id: "notice-today",
      endDate: "2027-01-03",
      noticePeriodDays: 30,
      renewalWindowDays: 90,
    };

    const result = analyzeContracts([contract], "2026-12-04");

    expect(result.contracts[0].daysUntilNotice).toBe(0);
    expect(result.contracts[0].lifecycleStatus).toBe("notice-due");
  });

  it("does not mutate the input records", () => {
    const input = sampleContracts.map((contract) => ({ ...contract }));
    const before = JSON.stringify(input);

    analyzeContracts(input, "2026-12-04");

    expect(JSON.stringify(input)).toBe(before);
  });

  it("supports an empty contract array", () => {
    const result = analyzeContracts([], "2026-12-04");

    expect(result.contracts).toEqual([]);
    expect(result.summary.totalContracts).toBe(0);
    expect(result.summary.totalAnnualValueCents).toBe(0);
  });

  it("rejects duplicate contract IDs", () => {
    expect(() =>
      analyzeContracts(
        [sampleContracts[0], { ...sampleContracts[0] }],
        "2026-12-04",
      ),
    ).toThrow(/Duplicate contract id/);
  });

  it("rejects invalid reference dates", () => {
    expect(() => analyzeContracts(sampleContracts, "2026-02-30")).toThrow(
      /asOfDate/,
    );
  });

  it("rejects invalid contract date ranges", () => {
    const invalid = {
      ...sampleContracts[0],
      startDate: "2027-02-01",
      endDate: "2027-01-01",
    };

    expect(() => analyzeContracts([invalid], "2026-12-04")).toThrow(
      /startDate/,
    );
  });

  it("rejects invalid numeric values and approval statuses", () => {
    expect(() =>
      analyzeContracts(
        [{ ...sampleContracts[0], noticePeriodDays: -1 }],
        "2026-12-04",
      ),
    ).toThrow(/noticePeriodDays/);

    expect(() =>
      analyzeContracts(
        [{ ...sampleContracts[0], annualValueCents: 1.5 }],
        "2026-12-04",
      ),
    ).toThrow(/annualValueCents/);

    expect(() =>
      analyzeContracts(
        [{ ...sampleContracts[0], approvalStatus: "waiting" }],
        "2026-12-04",
      ),
    ).toThrow(/approvalStatus/);
  });
});

describe("Contract renewal workbench", () => {
  it("renders the portfolio summary and contract register", () => {
    render(<App />);

    expect(screen.getByTestId("contract-renewal-workbench")).toBeTruthy();
    expect(screen.getByTestId("renewal-summary")).toBeTruthy();
    expect(screen.getByTestId("contract-table")).toBeTruthy();
    expect(screen.getByTestId("total-contracts").textContent).toBe(
      String(MOCK_CONTRACTS.length),
    );
    expect(screen.getByTestId("total-annual-value").textContent).toContain("$");
  });

  it("shows contract rows and a pending approval queue", () => {
    render(<App />);

    expect(screen.getByTestId("contract-row-cloud-hosting")).toBeTruthy();
    expect(screen.getByTestId("approval-queue")).toBeTruthy();
    expect(screen.getByTestId("approval-row-cloud-hosting")).toBeTruthy();
  });

  it("updates lifecycle statuses when the reference date changes", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("as-of-date"), {
      target: { value: "2027-03-01" },
    });

    expect(
      screen.getByTestId("contract-row-cloud-hosting").textContent,
    ).toContain("expired");
  });

  it("approves a pending contract and updates the summary and queue", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("approve-contract-cloud-hosting"));

    expect(
      screen.getByTestId("approval-status-cloud-hosting").textContent,
    ).toContain("approved");
    expect(screen.queryByTestId("approval-row-cloud-hosting")).toBeNull();
    expect(screen.getByTestId("pending-approvals").textContent).toBe("2");
  });

  it("rejects a pending contract and removes it from the queue", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("reject-contract-payroll-platform"));

    expect(
      screen.getByTestId("approval-status-payroll-platform").textContent,
    ).toContain("rejected");
    expect(screen.queryByTestId("approval-row-payroll-platform")).toBeNull();
  });

  it("does not allow a second decision after a contract is decided", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("approve-contract-cloud-hosting"));

    expect(screen.queryByTestId("approve-contract-cloud-hosting")).toBeNull();
    expect(
      screen.getByTestId("approval-status-cloud-hosting").textContent,
    ).toContain("approved");
  });

  it("filters contracts by name or vendor", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("contract-search"), {
      target: { value: "Northstar" },
    });

    expect(screen.getByTestId("contract-row-cloud-hosting")).toBeTruthy();
    expect(screen.queryByTestId("contract-row-payroll-platform")).toBeNull();
  });

  it("filters contracts by lifecycle status", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("lifecycle-filter"), {
      target: { value: "expired" },
    });

    expect(screen.getByTestId("contract-row-crm-license")).toBeTruthy();
    expect(screen.queryByTestId("contract-row-cloud-hosting")).toBeNull();
  });

  it("filters contracts by approval status", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("approval-filter"), {
      target: { value: "approved" },
    });

    expect(screen.getByTestId("contract-row-office-lease")).toBeTruthy();
    expect(screen.queryByTestId("contract-row-cloud-hosting")).toBeNull();
  });

  it("shows an empty state when filters match no contracts", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("contract-search"), {
      target: { value: "no matching vendor" },
    });

    expect(screen.getByTestId("empty-contracts")).toBeTruthy();
  });

  it("resets the reference date, filters, and approval decisions", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("as-of-date"), {
      target: { value: "2027-03-01" },
    });
    fireEvent.change(screen.getByTestId("contract-search"), {
      target: { value: "Northstar" },
    });
    fireEvent.click(screen.getByTestId("approve-contract-cloud-hosting"));

    fireEvent.click(screen.getByTestId("reset-workbench"));

    expect(screen.getByTestId("as-of-date").value).toBe(INITIAL_AS_OF_DATE);
    expect(screen.getByTestId("contract-search").value).toBe("");
    expect(
      screen.getByTestId("approval-status-cloud-hosting").textContent,
    ).toContain("pending");
    expect(screen.getByTestId("approval-row-cloud-hosting")).toBeTruthy();
    expect(screen.getByTestId("contract-row-payroll-platform")).toBeTruthy();
  });
});
