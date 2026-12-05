import React from "react";
import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import {
  App,
  MOCK_INVOICES,
  MOCK_PAYMENTS,
  calculateReceivablesAging,
} from "../src/App.jsx";

describe("calculateReceivablesAging", () => {
  it("calculates outstanding balances after aggregating partial payments", () => {
    const result = calculateReceivablesAging(
      MOCK_INVOICES,
      MOCK_PAYMENTS,
      "2026-12-04",
    );

    const invoice = result.invoices.find((item) => item.id === "INV-1002");

    expect(invoice.paidCents).toBe(30000);
    expect(invoice.outstandingCents).toBe(50000);
  });

  it("classifies outstanding balances into the correct aging buckets", () => {
    const result = calculateReceivablesAging(
      MOCK_INVOICES,
      MOCK_PAYMENTS,
      "2026-12-04",
    );

    expect(result.summary.currentCents).toBe(100000);
    expect(result.summary.days1To30Cents).toBe(50000);
    expect(result.summary.days31To60Cents).toBe(60000);
    expect(result.summary.days61To90Cents).toBe(30000);
    expect(result.summary.over90DaysCents).toBe(100000);
  });

  it("uses exact aging bucket boundaries", () => {
    const invoices = [
      {
        id: "I-0",
        customer: "A",
        invoiceDate: "2026-01-01",
        dueDate: "2026-12-04",
        amountCents: 100,
      },
      {
        id: "I-1",
        customer: "A",
        invoiceDate: "2026-01-01",
        dueDate: "2026-12-03",
        amountCents: 100,
      },
      {
        id: "I-30",
        customer: "A",
        invoiceDate: "2026-01-01",
        dueDate: "2026-11-04",
        amountCents: 100,
      },
      {
        id: "I-31",
        customer: "A",
        invoiceDate: "2026-01-01",
        dueDate: "2026-11-03",
        amountCents: 100,
      },
      {
        id: "I-60",
        customer: "A",
        invoiceDate: "2026-01-01",
        dueDate: "2026-10-05",
        amountCents: 100,
      },
      {
        id: "I-61",
        customer: "A",
        invoiceDate: "2026-01-01",
        dueDate: "2026-10-04",
        amountCents: 100,
      },
      {
        id: "I-90",
        customer: "A",
        invoiceDate: "2026-01-01",
        dueDate: "2026-09-05",
        amountCents: 100,
      },
      {
        id: "I-91",
        customer: "A",
        invoiceDate: "2026-01-01",
        dueDate: "2026-09-04",
        amountCents: 100,
      },
    ];

    const result = calculateReceivablesAging(invoices, [], "2026-12-04");
    const byId = Object.fromEntries(
      result.invoices.map((item) => [item.id, item]),
    );

    expect(byId["I-0"].status).toBe("CURRENT");
    expect(byId["I-1"].status).toBe("DAYS_1_30");
    expect(byId["I-30"].status).toBe("DAYS_1_30");
    expect(byId["I-31"].status).toBe("DAYS_31_60");
    expect(byId["I-60"].status).toBe("DAYS_31_60");
    expect(byId["I-61"].status).toBe("DAYS_61_90");
    expect(byId["I-90"].status).toBe("DAYS_61_90");
    expect(byId["I-91"].status).toBe("DAYS_OVER_90");
  });

  it("assigns PAID status when payments fully settle an invoice", () => {
    const result = calculateReceivablesAging(
      MOCK_INVOICES,
      MOCK_PAYMENTS,
      "2026-12-04",
    );

    const invoice = result.invoices.find((item) => item.id === "INV-1006");

    expect(invoice.paidCents).toBe(50000);
    expect(invoice.outstandingCents).toBe(0);
    expect(invoice.status).toBe("PAID");
    expect(result.summary.paidCount).toBe(1);
  });

  it("does not produce a negative outstanding balance for overpayments", () => {
    const invoices = [
      {
        id: "I-1",
        customer: "Customer",
        invoiceDate: "2026-11-01",
        dueDate: "2026-11-30",
        amountCents: 10000,
      },
    ];

    const payments = [
      {
        id: "P-1",
        invoiceId: "I-1",
        paymentDate: "2026-11-10",
        amountCents: 12000,
      },
    ];

    const result = calculateReceivablesAging(invoices, payments, "2026-12-04");

    expect(result.invoices[0].paidCents).toBe(12000);
    expect(result.invoices[0].outstandingCents).toBe(0);
    expect(result.invoices[0].status).toBe("PAID");
    expect(result.summary.totalOutstandingCents).toBe(0);
  });

  it("calculates total invoiced, paid, and outstanding amounts", () => {
    const result = calculateReceivablesAging(
      MOCK_INVOICES,
      MOCK_PAYMENTS,
      "2026-12-04",
    );

    expect(result.summary.invoiceCount).toBe(6);
    expect(result.summary.paidCount).toBe(1);
    expect(result.summary.outstandingCount).toBe(5);
    expect(result.summary.totalInvoicedCents).toBe(450000);
    expect(result.summary.totalPaidCents).toBe(110000);
    expect(result.summary.totalOutstandingCents).toBe(340000);
  });

  it("recalculates days overdue using the supplied as-of date", () => {
    const invoices = [
      {
        id: "I-1",
        customer: "Customer",
        invoiceDate: "2026-11-01",
        dueDate: "2026-11-30",
        amountCents: 10000,
      },
    ];

    const result = calculateReceivablesAging(invoices, [], "2026-12-04");

    expect(result.invoices[0].daysOverdue).toBe(4);
    expect(result.invoices[0].status).toBe("DAYS_1_30");
  });

  it("treats the due date as current on the due date", () => {
    const invoices = [
      {
        id: "I-1",
        customer: "Customer",
        invoiceDate: "2026-11-01",
        dueDate: "2026-12-04",
        amountCents: 10000,
      },
    ];

    const result = calculateReceivablesAging(invoices, [], "2026-12-04");

    expect(result.invoices[0].daysOverdue).toBe(0);
    expect(result.invoices[0].status).toBe("CURRENT");
  });

  it("does not mutate invoice or payment inputs", () => {
    const invoices = structuredClone(MOCK_INVOICES);
    const payments = structuredClone(MOCK_PAYMENTS);
    const before = structuredClone({ invoices, payments });

    calculateReceivablesAging(invoices, payments, "2026-12-04");

    expect({ invoices, payments }).toEqual(before);
  });

  it("rejects non-array invoice and payment collections", () => {
    expect(() => calculateReceivablesAging({}, [], "2026-12-04")).toThrow(
      /invoices/i,
    );
    expect(() => calculateReceivablesAging([], {}, "2026-12-04")).toThrow(
      /payments/i,
    );
  });

  it("rejects duplicate invoice and payment IDs", () => {
    const invoice = {
      id: "I-1",
      customer: "Customer",
      invoiceDate: "2026-11-01",
      dueDate: "2026-11-30",
      amountCents: 10000,
    };

    expect(() =>
      calculateReceivablesAging([invoice, { ...invoice }], [], "2026-12-04"),
    ).toThrow(/duplicate invoice/i);

    const payment = {
      id: "P-1",
      invoiceId: "I-1",
      paymentDate: "2026-11-10",
      amountCents: 1000,
    };

    expect(() =>
      calculateReceivablesAging(
        [invoice],
        [payment, { ...payment }],
        "2026-12-04",
      ),
    ).toThrow(/duplicate payment/i);
  });

  it("rejects payments referencing unknown invoices", () => {
    const payment = {
      id: "P-1",
      invoiceId: "UNKNOWN",
      paymentDate: "2026-11-10",
      amountCents: 1000,
    };

    expect(() =>
      calculateReceivablesAging([], [payment], "2026-12-04"),
    ).toThrow(/unknown invoice/i);
  });

  it("rejects invalid dates and due dates before invoice dates", () => {
    const invalidDate = [
      {
        id: "I-1",
        customer: "Customer",
        invoiceDate: "2026-02-30",
        dueDate: "2026-03-01",
        amountCents: 10000,
      },
    ];

    expect(() =>
      calculateReceivablesAging(invalidDate, [], "2026-12-04"),
    ).toThrow(/date/i);

    const invalidWindow = [
      {
        id: "I-2",
        customer: "Customer",
        invoiceDate: "2026-11-10",
        dueDate: "2026-11-09",
        amountCents: 10000,
      },
    ];

    expect(() =>
      calculateReceivablesAging(invalidWindow, [], "2026-12-04"),
    ).toThrow(/precede/i);
  });

  it("rejects non-positive or non-integer monetary amounts", () => {
    const base = {
      id: "I-1",
      customer: "Customer",
      invoiceDate: "2026-11-01",
      dueDate: "2026-11-30",
    };

    expect(() =>
      calculateReceivablesAging(
        [{ ...base, amountCents: 0 }],
        [],
        "2026-12-04",
      ),
    ).toThrow(/cents/i);

    expect(() =>
      calculateReceivablesAging(
        [{ ...base, amountCents: 100.5 }],
        [],
        "2026-12-04",
      ),
    ).toThrow(/cents/i);
  });

  it("rejects payments dated before their invoice date", () => {
    const invoices = [
      {
        id: "I-1",
        customer: "Customer",
        invoiceDate: "2026-11-10",
        dueDate: "2026-11-30",
        amountCents: 10000,
      },
    ];

    const payments = [
      {
        id: "P-1",
        invoiceId: "I-1",
        paymentDate: "2026-11-09",
        amountCents: 1000,
      },
    ];

    expect(() =>
      calculateReceivablesAging(invoices, payments, "2026-12-04"),
    ).toThrow(/precede/i);
  });
});

describe("Accounts Receivable Aging Dashboard UI", () => {
  it("renders aging buckets and receivables totals", () => {
    render(<App />);

    expect(screen.getByTestId("accounts-receivable-dashboard")).toBeTruthy();
    expect(screen.getByTestId("aging-buckets")).toBeTruthy();
    expect(screen.getByTestId("bucket-current").textContent).toBe("$1,000.00");
    expect(screen.getByTestId("bucket-1-30").textContent).toBe("$500.00");
    expect(screen.getByTestId("bucket-31-60").textContent).toBe("$600.00");
    expect(screen.getByTestId("bucket-61-90").textContent).toBe("$300.00");
    expect(screen.getByTestId("bucket-over-90").textContent).toBe("$1,000.00");
    expect(screen.getByTestId("outstanding-total").textContent).toBe(
      "$3,400.00",
    );
  });

  it("shows partial payment and outstanding amounts for an invoice", () => {
    render(<App />);

    const row = screen.getByTestId("invoice-row-INV-1002");

    expect(within(row).getByTestId("invoice-paid-INV-1002").textContent).toBe(
      "$300.00",
    );
    expect(
      within(row).getByTestId("invoice-outstanding-INV-1002").textContent,
    ).toBe("$500.00");
  });

  it("filters invoices by customer or invoice ID", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("customer-search"), {
      target: { value: "Northwind" },
    });

    expect(screen.getByTestId("invoice-row-INV-1001")).toBeTruthy();
    expect(screen.getByTestId("invoice-row-INV-1003")).toBeTruthy();
    expect(screen.queryByTestId("invoice-row-INV-1002")).toBeNull();
  });

  it("filters invoices by aging status", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("aging-status-filter"), {
      target: { value: "DAYS_OVER_90" },
    });

    expect(screen.getByTestId("invoice-row-INV-1005")).toBeTruthy();
    expect(screen.queryByTestId("invoice-row-INV-1001")).toBeNull();
  });

  it("filters fully paid invoices when outstanding-only is checked", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("outstanding-only-filter"));

    expect(screen.getByTestId("invoice-row-INV-1001")).toBeTruthy();
    expect(screen.queryByTestId("invoice-row-INV-1006")).toBeNull();
  });

  it("updates aging calculations when the as-of date changes", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("as-of-date"), {
      target: { value: "2026-12-20" },
    });

    expect(screen.getByTestId("bucket-current").textContent).toBe("$0.00");
    expect(screen.getByTestId("bucket-1-30").textContent).toBe("$1,500.00");
  });

  it("shows an empty state when filters have no matching invoices", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("customer-search"), {
      target: { value: "No Such Customer" },
    });

    expect(screen.getByTestId("empty-invoices")).toBeTruthy();
  });

  it("resets the date and all filters", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("as-of-date"), {
      target: { value: "2026-12-20" },
    });
    fireEvent.change(screen.getByTestId("customer-search"), {
      target: { value: "Northwind" },
    });
    fireEvent.change(screen.getByTestId("aging-status-filter"), {
      target: { value: "DAYS_OVER_90" },
    });
    fireEvent.click(screen.getByTestId("outstanding-only-filter"));

    fireEvent.click(screen.getByTestId("reset-filters"));

    expect(screen.getByTestId("as-of-date").value).toBe("2026-12-04");
    expect(screen.getByTestId("customer-search").value).toBe("");
    expect(screen.getByTestId("aging-status-filter").value).toBe("ALL");
    expect(screen.getByTestId("outstanding-only-filter").checked).toBe(false);
    expect(screen.getByTestId("invoice-row-INV-1006")).toBeTruthy();
  });
});
