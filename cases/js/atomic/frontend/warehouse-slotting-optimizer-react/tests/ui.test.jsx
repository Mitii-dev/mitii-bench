import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import {
  App,
  MOCK_PRODUCTS,
  MOCK_LOCATIONS,
  optimizeSlotting,
} from "../src/App.jsx";

afterEach(() => {
  cleanup();
});

function product(id, overrides = {}) {
  return {
    id,
    name: `Product ${id}`,
    sku: `SKU-${id}`,
    demandPerDay: 10,
    pickFrequencyPerDay: 5,
    requiredUnits: 10,
    dimensions: { width: 10, depth: 10, height: 10 },
    ...overrides,
  };
}

function location(id, overrides = {}) {
  return {
    id,
    name: `Location ${id}`,
    zone: "A",
    capacityUnits: 20,
    maxPickFrequencyPerDay: 10,
    pickDistanceMeters: 10,
    dimensions: { width: 20, depth: 20, height: 20 },
    ...overrides,
  };
}

describe("optimizeSlotting", () => {
  it("returns the required result structure for the mock inventory", () => {
    const result = optimizeSlotting(MOCK_PRODUCTS, MOCK_LOCATIONS);

    expect(result.totalProducts).toBe(MOCK_PRODUCTS.length);
    expect(result.assignedCount + result.unassignedCount).toBe(
      result.totalProducts,
    );
    expect(result.assignments).toHaveLength(result.assignedCount);
    expect(result.unassigned).toHaveLength(result.unassignedCount);
    expect(result.totalWeightedPickCost).toBeGreaterThanOrEqual(0);
  });

  it("assigns each product and location at most once", () => {
    const result = optimizeSlotting(MOCK_PRODUCTS, MOCK_LOCATIONS);

    const productIds = result.assignments.map((item) => item.productId);
    const locationIds = result.assignments.map((item) => item.locationId);

    expect(new Set(productIds).size).toBe(productIds.length);
    expect(new Set(locationIds).size).toBe(locationIds.length);
  });

  it("satisfies dimensions, capacity, and pick-frequency constraints", () => {
    const result = optimizeSlotting(MOCK_PRODUCTS, MOCK_LOCATIONS);

    result.assignments.forEach((assignment) => {
      const productRecord = MOCK_PRODUCTS.find(
        (item) => item.id === assignment.productId,
      );
      const locationRecord = MOCK_LOCATIONS.find(
        (item) => item.id === assignment.locationId,
      );

      expect(productRecord.requiredUnits).toBeLessThanOrEqual(
        locationRecord.capacityUnits,
      );
      expect(productRecord.pickFrequencyPerDay).toBeLessThanOrEqual(
        locationRecord.maxPickFrequencyPerDay,
      );

      ["width", "depth", "height"].forEach((dimension) => {
        expect(productRecord.dimensions[dimension]).toBeLessThanOrEqual(
          locationRecord.dimensions[dimension],
        );
      });
    });
  });

  it("maximizes assignment count instead of using a greedy first fit", () => {
    const products = [
      product("P-1", {
        dimensions: { width: 15, depth: 10, height: 10 },
      }),
      product("P-2", {
        dimensions: { width: 10, depth: 10, height: 10 },
      }),
    ];

    const locations = [
      location("L-1", {
        dimensions: { width: 10, depth: 10, height: 10 },
      }),
      location("L-2", {
        dimensions: { width: 20, depth: 20, height: 20 },
      }),
    ];

    const result = optimizeSlotting(products, locations);

    expect(result.assignedCount).toBe(2);
    expect(result.assignments).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ productId: "P-1", locationId: "L-2" }),
        expect.objectContaining({ productId: "P-2", locationId: "L-1" }),
      ]),
    );
  });

  it("minimizes weighted picking cost among maximum-cardinality plans", () => {
    const products = [
      product("P-1", { pickFrequencyPerDay: 10, demandPerDay: 100 }),
    ];

    const locations = [
      location("L-FAR", { pickDistanceMeters: 30 }),
      location("L-NEAR", { pickDistanceMeters: 5 }),
    ];

    const result = optimizeSlotting(products, locations);

    expect(result.assignments[0].locationId).toBe("L-NEAR");
    expect(result.totalWeightedPickCost).toBe(100);
  });

  it("uses deterministic lexical tie-breaking for equal-cost plans", () => {
    const products = [product("P-1"), product("P-2")];

    const locations = [location("L-1"), location("L-2")];

    const result = optimizeSlotting(products, locations);

    expect(result.assignments).toEqual([
      expect.objectContaining({ productId: "P-1", locationId: "L-1" }),
      expect.objectContaining({ productId: "P-2", locationId: "L-2" }),
    ]);
  });

  it("reports NO_COMPATIBLE_LOCATION when no location satisfies the constraints", () => {
    const products = [
      product("P-1", {
        dimensions: { width: 100, depth: 100, height: 100 },
      }),
    ];

    const result = optimizeSlotting(products, [location("L-1")]);

    expect(result.unassigned).toEqual([
      expect.objectContaining({
        productId: "P-1",
        reason: "NO_COMPATIBLE_LOCATION",
      }),
    ]);
  });

  it("reports LOCATION_CONTENTION when compatible locations are exhausted", () => {
    const products = [product("P-1"), product("P-2")];
    const locations = [location("L-1")];

    const result = optimizeSlotting(products, locations);

    expect(result.assignedCount).toBe(1);
    expect(result.unassigned).toEqual([
      expect.objectContaining({
        productId: "P-2",
        reason: "LOCATION_CONTENTION",
      }),
    ]);
  });

  it("reports NO_LOCATIONS when no storage locations are supplied", () => {
    const result = optimizeSlotting([product("P-1")], []);

    expect(result.assignedCount).toBe(0);
    expect(result.unassigned[0].reason).toBe("NO_LOCATIONS");
  });

  it("supports empty product input", () => {
    const result = optimizeSlotting([], [location("L-1")]);

    expect(result).toMatchObject({
      totalProducts: 0,
      assignedCount: 0,
      unassignedCount: 0,
      totalWeightedPickCost: 0,
      assignments: [],
      unassigned: [],
    });
  });

  it("does not mutate product or location inputs", () => {
    const products = MOCK_PRODUCTS.map((item) => ({
      ...item,
      dimensions: { ...item.dimensions },
    }));
    const locations = MOCK_LOCATIONS.map((item) => ({
      ...item,
      dimensions: { ...item.dimensions },
    }));

    const originalProducts = structuredClone(products);
    const originalLocations = structuredClone(locations);

    optimizeSlotting(products, locations);

    expect(products).toEqual(originalProducts);
    expect(locations).toEqual(originalLocations);
  });

  it("returns assignments and unassigned products in product ID order", () => {
    const products = [product("P-3"), product("P-1"), product("P-2")];

    const result = optimizeSlotting(products, [
      location("L-1"),
      location("L-2"),
    ]);

    expect(result.assignments.map((item) => item.productId)).toEqual([
      "P-1",
      "P-2",
    ]);
    expect(result.unassigned.map((item) => item.productId)).toEqual(["P-3"]);
  });

  it("rejects duplicate product IDs", () => {
    expect(() =>
      optimizeSlotting([product("P-1"), product("P-1")], [location("L-1")]),
    ).toThrow(/duplicate/i);
  });

  it("rejects duplicate location IDs", () => {
    expect(() =>
      optimizeSlotting([product("P-1")], [location("L-1"), location("L-1")]),
    ).toThrow(/duplicate/i);
  });

  it("rejects invalid dimensions", () => {
    expect(() =>
      optimizeSlotting(
        [
          product("P-1", {
            dimensions: { width: 0, depth: 10, height: 10 },
          }),
        ],
        [location("L-1")],
      ),
    ).toThrow(/dimensions/i);
  });

  it("rejects invalid product demand and stock values", () => {
    expect(() =>
      optimizeSlotting(
        [product("P-1", { demandPerDay: 0 })],
        [location("L-1")],
      ),
    ).toThrow();

    expect(() =>
      optimizeSlotting(
        [product("P-1", { requiredUnits: 0 })],
        [location("L-1")],
      ),
    ).toThrow();

    expect(() =>
      optimizeSlotting(
        [product("P-1", { pickFrequencyPerDay: -1 })],
        [location("L-1")],
      ),
    ).toThrow();
  });

  it("rejects invalid location capacity and distance", () => {
    expect(() =>
      optimizeSlotting(
        [product("P-1")],
        [location("L-1", { capacityUnits: 0 })],
      ),
    ).toThrow();

    expect(() =>
      optimizeSlotting(
        [product("P-1")],
        [location("L-1", { pickDistanceMeters: -1 })],
      ),
    ).toThrow();
  });
});

describe("Warehouse Slotting Planner UI", () => {
  it("renders input counts without showing fabricated optimization results", () => {
    render(<App />);

    expect(screen.getByTestId("warehouse-slotting-planner")).toBeTruthy();
    expect(screen.getByTestId("product-count").textContent).toBe("7 products");
    expect(screen.getByTestId("location-count").textContent).toBe(
      "6 locations",
    );
    expect(screen.queryByTestId("slotting-summary")).toBeNull();
    expect(screen.queryByTestId("slotting-results")).toBeNull();
  });

  it("runs the optimizer and displays the summary", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("optimize-slotting"));

    expect(screen.getByTestId("slotting-summary")).toBeTruthy();
    expect(
      Number(screen.getByTestId("assigned-count").textContent),
    ).toBeGreaterThan(0);
    expect(
      Number(screen.getByTestId("unassigned-count").textContent),
    ).toBeGreaterThanOrEqual(0);
    expect(
      Number(screen.getByTestId("total-weighted-pick-cost").textContent),
    ).toBeGreaterThanOrEqual(0);
  });

  it("renders assignment rows and unassigned products after optimization", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("optimize-slotting"));

    const assignedCount = Number(
      screen.getByTestId("assigned-count").textContent,
    );
    const unassignedCount = Number(
      screen.getByTestId("unassigned-count").textContent,
    );

    expect(assignedCount + unassignedCount).toBe(7);
    expect(screen.getByTestId("slotting-results")).toBeTruthy();
    expect(screen.getByTestId("unassigned-products")).toBeTruthy();
  });

  it("shows location utilization before and after optimization", () => {
    render(<App />);

    expect(screen.getByTestId("location-utilization")).toBeTruthy();

    fireEvent.click(screen.getByTestId("optimize-slotting"));

    const assignedLocations = MOCK_LOCATIONS.filter((locationRecord) => {
      const row = screen.getByTestId(`location-row-${locationRecord.id}`);
      return row.textContent.includes("Assigned");
    });

    expect(assignedLocations.length).toBeGreaterThan(0);
  });

  it("resets the previous optimization result", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("optimize-slotting"));
    expect(screen.getByTestId("slotting-summary")).toBeTruthy();

    fireEvent.click(screen.getByTestId("reset-slotting"));

    expect(screen.queryByTestId("slotting-summary")).toBeNull();
    expect(screen.queryByTestId("slotting-results")).toBeNull();
    expect(screen.getByTestId("product-count").textContent).toBe("7 products");
    expect(screen.getByTestId("location-count").textContent).toBe(
      "6 locations",
    );
  });
});
