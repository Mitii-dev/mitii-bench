import React from "react";
import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import {
  App,
  MOCK_INVOICES,
  MOCK_PURCHASE_ORDERS,
  MOCK_RECEIPTS,
  reconcilePurchaseOrder,
} from "../src/App.jsx";

describe("reconcilePurchaseOrder", () => {
  it("aggregates multiple receipt documents before comparing quantities", () => {
    const result = reconcilePurchaseOrder(
      MOCK_PURCHASE_ORDERS[0],
      MOCK_RECEIPTS,
      MOCK_INVOICES,
    );

    const paper = result.lines.find(
      (line) => line.purchaseOrderLineId === "POL-001",
    );

    expect(paper.receivedQty).toBe(100);
    expect(paper.invoicedQty).toBe(100);
    expect(paper.status).toBe("MATCHED");
  });

  it("detects a price variance while quantities reconcile", () => {
    const result = reconcilePurchaseOrder(
      MOCK_PURCHASE_ORDERS[0],
      MOCK_RECEIPTS,
      MOCK_INVOICES,
    );

    const pens = result.lines.find(
      (line) => line.purchaseOrderLineId === "POL-002",
    );

    expect(pens.quantityVariance).toBe(false);
    expect(pens.priceVariance).toBe(true);
    expect(pens.status).toBe("PRICE_VARIANCE");
    expect(pens.invoiceUnitPriceCents).toBe(135);
  });

  it("detects a quantity variance when invoiced quantity differs from received quantity", () => {
    const result = reconcilePurchaseOrder(
      MOCK_PURCHASE_ORDERS[0],
      MOCK_RECEIPTS,
      MOCK_INVOICES,
    );

    const staplers = result.lines.find(
      (line) => line.purchaseOrderLineId === "POL-005",
    );

    expect(staplers.receivedQty).toBe(20);
    expect(staplers.invoicedQty).toBe(18);
    expect(staplers.quantityVariance).toBe(true);
    expect(staplers.status).toBe("QUANTITY_VARIANCE");
  });

  it("detects both quantity and price variances", () => {
    const po = {
      id: "PO-1",
      lines: [
        {
          id: "LINE-1",
          sku: "SKU-1",
          description: "Test item",
          orderedQty: 10,
          unitPriceCents: 100,
        },
      ],
    };

    const receipts = [
      {
        id: "GR-1",
        purchaseOrderId: "PO-1",
        lines: [{ purchaseOrderLineId: "LINE-1", sku: "SKU-1", quantity: 8 }],
      },
    ];

    const invoices = [
      {
        id: "INV-1",
        purchaseOrderId: "PO-1",
        lines: [
          {
            purchaseOrderLineId: "LINE-1",
            sku: "SKU-1",
            quantity: 9,
            unitPriceCents: 120,
          },
        ],
      },
    ];

    const line = reconcilePurchaseOrder(po, receipts, invoices).lines[0];

    expect(line.quantityVariance).toBe(true);
    expect(line.priceVariance).toBe(true);
    expect(line.status).toBe("BOTH_VARIANCES");
  });

  it("distinguishes missing receipts, invoices, and both documents", () => {
    const po = {
      id: "PO-2",
      lines: [
        {
          id: "L-1",
          sku: "A",
          description: "A",
          orderedQty: 2,
          unitPriceCents: 100,
        },
        {
          id: "L-2",
          sku: "B",
          description: "B",
          orderedQty: 2,
          unitPriceCents: 100,
        },
        {
          id: "L-3",
          sku: "C",
          description: "C",
          orderedQty: 2,
          unitPriceCents: 100,
        },
      ],
    };

    const receipts = [
      {
        id: "GR-2",
        purchaseOrderId: "PO-2",
        lines: [{ purchaseOrderLineId: "L-2", sku: "B", quantity: 2 }],
      },
    ];

    const invoices = [
      {
        id: "INV-2",
        purchaseOrderId: "PO-2",
        lines: [
          {
            purchaseOrderLineId: "L-1",
            sku: "A",
            quantity: 2,
            unitPriceCents: 100,
          },
        ],
      },
    ];

    const result = reconcilePurchaseOrder(po, receipts, invoices);

    expect(result.lines.map((line) => line.status)).toEqual([
      "MISSING_RECEIPT",
      "MISSING_INVOICE",
      "MISSING_BOTH",
    ]);
    expect(result.summary.missingReceipt).toBe(1);
    expect(result.summary.missingInvoice).toBe(1);
    expect(result.summary.missingBoth).toBe(1);
  });

  it("ignores receipts and invoices belonging to another purchase order", () => {
    const po = {
      id: "PO-CURRENT",
      lines: [
        {
          id: "L-1",
          sku: "SKU-1",
          description: "Item",
          orderedQty: 5,
          unitPriceCents: 200,
        },
      ],
    };

    const receipts = [
      {
        id: "GR-OTHER",
        purchaseOrderId: "PO-OTHER",
        lines: [{ purchaseOrderLineId: "L-1", sku: "SKU-1", quantity: 5 }],
      },
    ];

    const invoices = [
      {
        id: "INV-OTHER",
        purchaseOrderId: "PO-OTHER",
        lines: [
          {
            purchaseOrderLineId: "L-1",
            sku: "SKU-1",
            quantity: 5,
            unitPriceCents: 200,
          },
        ],
      },
    ];

    const line = reconcilePurchaseOrder(po, receipts, invoices).lines[0];

    expect(line.receivedQty).toBe(0);
    expect(line.invoicedQty).toBe(0);
    expect(line.status).toBe("MISSING_BOTH");
  });

  it("does not match a line with the correct line ID but a different SKU", () => {
    const po = {
      id: "PO-3",
      lines: [
        {
          id: "L-1",
          sku: "EXPECTED",
          description: "Item",
          orderedQty: 2,
          unitPriceCents: 100,
        },
      ],
    };

    const receipts = [
      {
        id: "GR-3",
        purchaseOrderId: "PO-3",
        lines: [{ purchaseOrderLineId: "L-1", sku: "WRONG", quantity: 2 }],
      },
    ];

    const invoices = [
      {
        id: "INV-3",
        purchaseOrderId: "PO-3",
        lines: [
          {
            purchaseOrderLineId: "L-1",
            sku: "WRONG",
            quantity: 2,
            unitPriceCents: 100,
          },
        ],
      },
    ];

    const line = reconcilePurchaseOrder(po, receipts, invoices).lines[0];

    expect(line.receivedQty).toBe(0);
    expect(line.invoicedQty).toBe(0);
    expect(line.status).toBe("MISSING_BOTH");
  });

  it("flags inconsistent unit prices across invoice documents", () => {
    const po = {
      id: "PO-4",
      lines: [
        {
          id: "L-1",
          sku: "SKU-1",
          description: "Item",
          orderedQty: 4,
          unitPriceCents: 100,
        },
      ],
    };

    const receipts = [
      {
        id: "GR-4",
        purchaseOrderId: "PO-4",
        lines: [{ purchaseOrderLineId: "L-1", sku: "SKU-1", quantity: 4 }],
      },
    ];

    const invoices = [
      {
        id: "INV-4A",
        purchaseOrderId: "PO-4",
        lines: [
          {
            purchaseOrderLineId: "L-1",
            sku: "SKU-1",
            quantity: 2,
            unitPriceCents: 100,
          },
        ],
      },
      {
        id: "INV-4B",
        purchaseOrderId: "PO-4",
        lines: [
          {
            purchaseOrderLineId: "L-1",
            sku: "SKU-1",
            quantity: 2,
            unitPriceCents: 110,
          },
        ],
      },
    ];

    const line = reconcilePurchaseOrder(po, receipts, invoices).lines[0];

    expect(line.invoicedQty).toBe(4);
    expect(line.priceVariance).toBe(true);
    expect(line.status).toBe("PRICE_VARIANCE");
  });

  it("calculates monetary totals in integer cents", () => {
    const po = {
      id: "PO-5",
      lines: [
        {
          id: "L-1",
          sku: "SKU-1",
          description: "Item",
          orderedQty: 3,
          unitPriceCents: 125,
        },
      ],
    };

    const receipts = [
      {
        id: "GR-5",
        purchaseOrderId: "PO-5",
        lines: [{ purchaseOrderLineId: "L-1", sku: "SKU-1", quantity: 3 }],
      },
    ];

    const invoices = [
      {
        id: "INV-5",
        purchaseOrderId: "PO-5",
        lines: [
          {
            purchaseOrderLineId: "L-1",
            sku: "SKU-1",
            quantity: 3,
            unitPriceCents: 125,
          },
        ],
      },
    ];

    const result = reconcilePurchaseOrder(po, receipts, invoices);

    expect(result.summary.totalOrderedAmountCents).toBe(375);
    expect(result.summary.totalReceivedAmountCents).toBe(375);
    expect(result.summary.totalInvoicedAmountCents).toBe(375);
  });

  it("does not mutate its input records", () => {
    const po = structuredClone(MOCK_PURCHASE_ORDERS[0]);
    const receipts = structuredClone(MOCK_RECEIPTS);
    const invoices = structuredClone(MOCK_INVOICES);

    const before = structuredClone({ po, receipts, invoices });

    reconcilePurchaseOrder(po, receipts, invoices);

    expect({ po, receipts, invoices }).toEqual(before);
  });

  it("rejects duplicate purchase order line IDs", () => {
    const po = {
      id: "PO-6",
      lines: [
        {
          id: "L-1",
          sku: "A",
          description: "A",
          orderedQty: 1,
          unitPriceCents: 100,
        },
        {
          id: "L-1",
          sku: "B",
          description: "B",
          orderedQty: 1,
          unitPriceCents: 100,
        },
      ],
    };

    expect(() => reconcilePurchaseOrder(po, [], [])).toThrow(/duplicate/i);
  });

  it("rejects invalid quantities and monetary values", () => {
    const invalidQuantity = {
      id: "PO-7",
      lines: [
        {
          id: "L-1",
          sku: "A",
          description: "A",
          orderedQty: 0,
          unitPriceCents: 100,
        },
      ],
    };

    expect(() => reconcilePurchaseOrder(invalidQuantity, [], [])).toThrow(
      /positive/i,
    );

    const invalidPrice = {
      id: "PO-8",
      lines: [
        {
          id: "L-1",
          sku: "A",
          description: "A",
          orderedQty: 1,
          unitPriceCents: 1.5,
        },
      ],
    };

    expect(() => reconcilePurchaseOrder(invalidPrice, [], [])).toThrow(
      /cents/i,
    );
  });

  it("rejects non-array receipt and invoice collections", () => {
    const po = {
      id: "PO-9",
      lines: [
        {
          id: "L-1",
          sku: "A",
          description: "A",
          orderedQty: 1,
          unitPriceCents: 100,
        },
      ],
    };

    expect(() => reconcilePurchaseOrder(po, {}, [])).toThrow(/receipts/i);
    expect(() => reconcilePurchaseOrder(po, [], {})).toThrow(/invoices/i);
  });
});

describe("Purchase Order Three-Way Matching UI", () => {
  it("renders purchase orders and the initial reconciliation", () => {
    render(<App />);

    expect(screen.getByTestId("three-way-match-console")).toBeTruthy();
    expect(screen.getByTestId("purchase-order-select")).toBeTruthy();
    expect(screen.getByTestId("match-results")).toBeTruthy();
    expect(screen.getByTestId("variance-summary")).toBeTruthy();
    expect(screen.getByTestId("match-row-POL-001")).toBeTruthy();
  });

  it("shows variance counts for the selected purchase order", () => {
    render(<App />);

    expect(screen.getByTestId("matched-count").textContent).toBe("3");
    expect(screen.getByTestId("quantity-variance-count").textContent).toBe("1");
    expect(screen.getByTestId("price-variance-count").textContent).toBe("1");
  });

  it("filters reconciliation rows by status", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("status-filter"), {
      target: { value: "PRICE_VARIANCE" },
    });

    expect(screen.getByTestId("match-row-POL-002")).toBeTruthy();
    expect(screen.queryByTestId("match-row-POL-001")).toBeNull();
  });

  it("shows discrepant lines in the review section", () => {
    render(<App />);

    const review = screen.getByTestId("unmatched-lines");

    expect(within(review).getByTestId("unmatched-row-POL-002")).toBeTruthy();
    expect(within(review).getByTestId("unmatched-row-POL-005")).toBeTruthy();
    expect(within(review).queryByTestId("unmatched-row-POL-001")).toBeNull();
  });

  it("changes purchase order and requires reconciliation again", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("purchase-order-select"), {
      target: { value: "PO-2026-002" },
    });

    expect(screen.getByTestId("empty-results")).toBeTruthy();

    fireEvent.click(screen.getByTestId("reconcile-button"));

    expect(screen.getByTestId("match-row-POL-101")).toBeTruthy();
    expect(screen.queryByTestId("match-row-POL-001")).toBeNull();
  });

  it("resets the selection and status filter", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("status-filter"), {
      target: { value: "PRICE_VARIANCE" },
    });
    fireEvent.change(screen.getByTestId("purchase-order-select"), {
      target: { value: "PO-2026-002" },
    });
    fireEvent.click(screen.getByTestId("reset-button"));

    expect(screen.getByTestId("purchase-order-select").value).toBe(
      "PO-2026-001",
    );
    expect(screen.getByTestId("status-filter").value).toBe("ALL");
    expect(screen.getByTestId("match-row-POL-001")).toBeTruthy();
  });
});
