import React from "react";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import {
  App,
  MOCK_LOTS,
  MOCK_MOVEMENTS,
  getLotStatus,
  getLotMovementHistory,
  lookupRecall,
} from "../src/App.jsx";

afterEach(() => {
  cleanup();
});

const inspectionTime = Date.parse("2026-08-15T12:00:00.000Z");

function makeLot(overrides = {}) {
  return {
    id: "LOT-TEST",
    productName: "Test Product",
    sku: "TEST-100",
    supplier: "Test Supplier",
    supplierId: "SUP-TEST",
    receivedAt: "2026-01-01T00:00:00.000Z",
    expiryDate: "2027-01-01T00:00:00.000Z",
    quantityReceived: 100,
    quantityAvailable: 80,
    recallStatus: "CLEAR",
    ...overrides,
  };
}

describe("getLotStatus", () => {
  it("returns IN_STOCK when available quantity is above the low-stock threshold", () => {
    expect(getLotStatus(makeLot(), inspectionTime)).toBe("IN_STOCK");
  });

  it("returns LOW_STOCK at or below 20 percent of received quantity", () => {
    expect(
      getLotStatus(makeLot({ quantityAvailable: 20 }), inspectionTime),
    ).toBe("LOW_STOCK");

    expect(
      getLotStatus(makeLot({ quantityAvailable: 1 }), inspectionTime),
    ).toBe("LOW_STOCK");
  });

  it("returns DEPLETED when available quantity is zero", () => {
    expect(
      getLotStatus(makeLot({ quantityAvailable: 0 }), inspectionTime),
    ).toBe("DEPLETED");
  });

  it("returns EXPIRED at the expiry boundary", () => {
    const lot = makeLot({
      expiryDate: new Date(inspectionTime).toISOString(),
    });

    expect(getLotStatus(lot, inspectionTime)).toBe("EXPIRED");
  });

  it("returns RECALLED before considering expiry or stock quantity", () => {
    const lot = makeLot({
      recallStatus: "RECALLED",
      expiryDate: "2026-01-01T00:00:00.000Z",
      quantityAvailable: 0,
    });

    expect(getLotStatus(lot, inspectionTime)).toBe("RECALLED");
  });

  it("checks expiry before depleted stock", () => {
    const lot = makeLot({
      expiryDate: "2026-01-01T00:00:00.000Z",
      quantityAvailable: 0,
    });

    expect(getLotStatus(lot, inspectionTime)).toBe("EXPIRED");
  });

  it("does not mutate the lot", () => {
    const lot = makeLot();
    const original = { ...lot };

    getLotStatus(lot, inspectionTime);

    expect(lot).toEqual(original);
  });

  it("rejects invalid dates and stock quantities", () => {
    expect(() =>
      getLotStatus(makeLot({ expiryDate: "invalid" }), inspectionTime),
    ).toThrow();

    expect(() =>
      getLotStatus(makeLot({ quantityAvailable: 120 }), inspectionTime),
    ).toThrow();

    expect(() =>
      getLotStatus(makeLot({ quantityReceived: -1 }), inspectionTime),
    ).toThrow();
  });
});

describe("getLotMovementHistory", () => {
  it("returns only movements for the requested lot", () => {
    const history = getLotMovementHistory(MOCK_MOVEMENTS, "LOT-1001");

    expect(history).toHaveLength(4);
    expect(history.every((movement) => movement.lotId === "LOT-1001")).toBe(
      true,
    );
  });

  it("sorts movements from oldest to newest", () => {
    const movements = [
      {
        id: "MOV-LATE",
        lotId: "LOT-X",
        occurredAt: "2026-03-03T00:00:00.000Z",
      },
      {
        id: "MOV-EARLY",
        lotId: "LOT-X",
        occurredAt: "2026-03-01T00:00:00.000Z",
      },
      {
        id: "MOV-MIDDLE",
        lotId: "LOT-X",
        occurredAt: "2026-03-02T00:00:00.000Z",
      },
    ];

    expect(
      getLotMovementHistory(movements, "LOT-X").map((item) => item.id),
    ).toEqual(["MOV-EARLY", "MOV-MIDDLE", "MOV-LATE"]);
  });

  it("does not mutate the supplied movements array", () => {
    const movements = [...MOCK_MOVEMENTS];
    const original = [...movements];

    getLotMovementHistory(movements, "LOT-1001");

    expect(movements).toEqual(original);
  });

  it("returns an empty array when the lot has no movements", () => {
    expect(getLotMovementHistory(MOCK_MOVEMENTS, "UNKNOWN")).toEqual([]);
  });

  it("rejects a non-array movements argument", () => {
    expect(() => getLotMovementHistory(null, "LOT-1001")).toThrow();
  });
});

describe("lookupRecall", () => {
  it("matches lot IDs case-insensitively", () => {
    expect(lookupRecall(MOCK_LOTS, "lot-1004").map((lot) => lot.id)).toEqual([
      "LOT-1004",
    ]);
  });

  it("matches partial product names", () => {
    expect(lookupRecall(MOCK_LOTS, "chocolate").map((lot) => lot.id)).toEqual([
      "LOT-1005",
    ]);
  });

  it("matches SKUs", () => {
    expect(lookupRecall(MOCK_LOTS, "OAT-1").map((lot) => lot.id)).toEqual([
      "LOT-1001",
    ]);
  });

  it("matches supplier names and supplier IDs", () => {
    expect(
      lookupRecall(MOCK_LOTS, "green valley").map((lot) => lot.id),
    ).toEqual(["LOT-1001", "LOT-1004"]);

    expect(lookupRecall(MOCK_LOTS, "sup-103").map((lot) => lot.id)).toEqual([
      "LOT-1003",
      "LOT-1006",
    ]);
  });

  it("returns recalled and non-recalled matching lots", () => {
    const results = lookupRecall(MOCK_LOTS, "nutrisource");

    expect(results.map((lot) => lot.id)).toEqual(["LOT-1002", "LOT-1008"]);
    expect(results.some((lot) => lot.recallStatus === "CLEAR")).toBe(true);
  });

  it("returns no results for an empty query", () => {
    expect(lookupRecall(MOCK_LOTS, "")).toEqual([]);
    expect(lookupRecall(MOCK_LOTS, "   ")).toEqual([]);
  });

  it("does not mutate the supplied lot records", () => {
    const lots = MOCK_LOTS.map((lot) => ({ ...lot }));
    const original = lots.map((lot) => ({ ...lot }));

    lookupRecall(lots, "green");

    expect(lots).toEqual(original);
  });

  it("rejects a non-array lots argument", () => {
    expect(() => lookupRecall(null, "green")).toThrow();
  });
});

describe("Inventory Lot Traceability UI", () => {
  it("renders the inventory dashboard and initial lot records", () => {
    render(<App />);

    expect(screen.getByTestId("inventory-lot-traceability")).toBeTruthy();
    expect(screen.getByTestId("lot-list")).toBeTruthy();
    expect(screen.getByTestId("lot-count").textContent).toBe("8 of 8 lots");
    expect(screen.getByTestId("lot-row-LOT-1001")).toBeTruthy();
    expect(screen.getByTestId("lot-row-LOT-1008")).toBeTruthy();
  });

  it("filters lots by product, lot ID, SKU, and supplier", () => {
    render(<App />);

    const search = screen.getByTestId("lot-search");

    fireEvent.change(search, { target: { value: "almond" } });
    expect(screen.getByTestId("lot-count").textContent).toBe("1 of 8 lots");
    expect(screen.getByTestId("lot-row-LOT-1002")).toBeTruthy();

    fireEvent.change(search, { target: { value: "SUP-103" } });
    expect(screen.getByTestId("lot-count").textContent).toBe("2 of 8 lots");

    fireEvent.change(search, { target: { value: "OAT-1" } });
    expect(screen.getByTestId("lot-count").textContent).toBe("1 of 8 lots");
  });

  it("clears the inventory search", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("lot-search"), {
      target: { value: "almond" },
    });
    fireEvent.click(screen.getByTestId("clear-search"));

    expect(screen.getByTestId("lot-search").value).toBe("");
    expect(screen.getByTestId("lot-count").textContent).toBe("8 of 8 lots");
  });

  it("shows details and movement history for the selected lot", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("lot-row-LOT-1001"));

    expect(screen.getByTestId("selected-lot-details").textContent).toContain(
      "Organic Oat Milk",
    );
    expect(screen.getByTestId("movement-history")).toBeTruthy();
    expect(screen.getByTestId("movement-row-MOV-001")).toBeTruthy();
    expect(screen.getByTestId("movement-row-MOV-004")).toBeTruthy();
  });

  it("changes selected lot and its movement history", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("lot-row-LOT-1002"));

    expect(screen.getByTestId("selected-lot-details").textContent).toContain(
      "Almond Butter",
    );
    expect(screen.getByTestId("movement-row-MOV-005")).toBeTruthy();
    expect(screen.queryByTestId("movement-row-MOV-001")).toBeNull();
  });

  it("shows recall lookup instructions before a query is submitted", () => {
    render(<App />);

    expect(screen.getByTestId("recall-lookup-results").textContent).toMatch(
      /enter a search term/i,
    );
  });

  it("finds matching lots by supplier and displays recall state", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("recall-query"), {
      target: { value: "green valley" },
    });
    fireEvent.click(screen.getByTestId("recall-lookup"));

    expect(screen.getByTestId("recall-result-LOT-1001")).toBeTruthy();
    expect(screen.getByTestId("recall-result-LOT-1004").textContent).toMatch(
      /recalled/i,
    );
    expect(screen.getByTestId("recall-lookup-results").textContent).toContain(
      "2 matches",
    );
  });

  it("shows a validation message when recall lookup is empty", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("recall-lookup"));

    expect(screen.getByRole("alert").textContent).toMatch(/enter/i);
    expect(screen.getByTestId("recall-lookup-results").textContent).toMatch(
      /enter a search term/i,
    );
  });

  it("clears recall lookup input and results", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("recall-query"), {
      target: { value: "SUP-101" },
    });
    fireEvent.click(screen.getByTestId("recall-lookup"));
    fireEvent.click(screen.getByTestId("clear-recall"));

    expect(screen.getByTestId("recall-query").value).toBe("");
    expect(screen.getByTestId("recall-lookup-results").textContent).toMatch(
      /enter a search term/i,
    );
  });

  it("selects a lot from recall lookup results", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("recall-query"), {
      target: { value: "LOT-1004" },
    });
    fireEvent.click(screen.getByTestId("recall-lookup"));
    fireEvent.click(screen.getByTestId("recall-result-LOT-1004"));

    expect(screen.getByTestId("selected-lot-details").textContent).toContain(
      "Coconut Water",
    );
  });

  it("updates expiry status when the inspection time changes", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("current-time"), {
      target: { value: "2026-12-01T12:00" },
    });

    expect(screen.getByTestId("lot-status-LOT-1005").textContent).toBe(
      "Expired",
    );
    expect(screen.getByTestId("lot-status-LOT-1004").textContent).toBe(
      "Recalled",
    );
  });

  it("shows an error for an invalid inspection time", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("current-time"), {
      target: { value: "" },
    });

    expect(screen.getByRole("alert").textContent).toMatch(/valid/i);
  });
});
