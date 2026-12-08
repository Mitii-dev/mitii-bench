import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { App, evaluateRecommendations } from "../src/App.jsx";

const products = [
  { id: "1", name: "Alpha", category: "Audio", price: 100, rating: 4.5 },
  { id: "2", name: "Beta", category: "Audio", price: 80, rating: 4.8 },
  { id: "3", name: "Gamma", category: "Fitness", price: 200, rating: 3.9 },
  { id: "4", name: "Delta", category: "Audio", price: 250, rating: 3.5 },
];

const signals = {
  preferredCategory: "Audio",
  maxPrice: 100,
  minRating: 4,
};

const rules = [
  {
    id: "category",
    label: "Preferred category",
    enabled: true,
    weight: 3,
    signal: "preferredCategory",
    productField: "category",
    operator: "equals",
  },
  {
    id: "price",
    label: "Maximum price",
    enabled: true,
    weight: 2,
    signal: "maxPrice",
    productField: "price",
    operator: "lte",
  },
  {
    id: "rating",
    label: "Minimum rating",
    enabled: true,
    weight: 1,
    signal: "minRating",
    productField: "rating",
    operator: "gte",
  },
];

describe("evaluateRecommendations", () => {
  it("scores products using every matching enabled rule", () => {
    const results = evaluateRecommendations(products, signals, rules);

    const beta = results.find((product) => product.id === "2");

    expect(beta.score).toBe(6);
    expect(beta.matchedRules).toEqual([
      "Preferred category",
      "Maximum price",
      "Minimum rating",
    ]);
  });

  it("excludes products that do not match any enabled rule", () => {
    const results = evaluateRecommendations(products, signals, rules);

    expect(results.some((product) => product.id === "3")).toBe(false);
  });

  it("ignores disabled rules", () => {
    const configuredRules = rules.map((rule) =>
      rule.id === "category" ? { ...rule, enabled: false } : rule,
    );

    const results = evaluateRecommendations(products, signals, configuredRules);

    const alpha = results.find((product) => product.id === "1");

    expect(alpha.matchedRules).toEqual(["Maximum price", "Minimum rating"]);
    expect(alpha.score).toBe(3);
  });

  it("uses rule weights when calculating recommendation scores", () => {
    const configuredRules = rules.map((rule) =>
      rule.id === "category" ? { ...rule, weight: 10 } : rule,
    );

    const results = evaluateRecommendations(products, signals, configuredRules);

    const alpha = results.find((product) => product.id === "1");

    expect(alpha.score).toBe(13);
  });

  it("sorts by score, then rating, then product name", () => {
    const results = evaluateRecommendations(products, signals, rules);

    expect(results.map((product) => product.name)).toEqual([
      "Beta",
      "Alpha",
      "Delta",
    ]);
  });

  it("uses product name alphabetically when score and rating tie", () => {
    const tiedProducts = [
      { id: "b", name: "Zebra", category: "Audio", price: 50, rating: 4.5 },
      { id: "a", name: "Apple", category: "Audio", price: 50, rating: 4.5 },
    ];

    const results = evaluateRecommendations(tiedProducts, signals, rules);

    expect(results.map((product) => product.name)).toEqual(["Apple", "Zebra"]);
  });

  it("does not match rules with missing numeric signals", () => {
    const results = evaluateRecommendations(
      products,
      { preferredCategory: "", maxPrice: null, minRating: undefined },
      rules,
    );

    expect(results).toEqual([]);
  });

  it("does not match products when a numeric signal is invalid", () => {
    const results = evaluateRecommendations(
      products,
      { ...signals, maxPrice: Number.NaN },
      rules.filter((rule) => rule.id === "price"),
    );

    expect(results).toEqual([]);
  });

  it("ignores negative or invalid rule weights", () => {
    const configuredRules = [
      { ...rules[0], weight: -5 },
      { ...rules[1], weight: "invalid" },
    ];

    const results = evaluateRecommendations(products, signals, configuredRules);

    expect(results).toEqual([]);
  });

  it("returns an empty list for invalid product or rule collections", () => {
    expect(evaluateRecommendations(null, signals, rules)).toEqual([]);
    expect(evaluateRecommendations(products, signals, null)).toEqual([]);
  });
});

describe("Recommendation Rules Studio", () => {
  it("renders preference signals, configurable rules, and recommendations", () => {
    render(<App />);

    expect(
      screen.getByRole("heading", { name: "Recommendation Rules Studio" }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("combobox", { name: "Preferred category" }),
    ).toHaveValue("Audio");
    expect(
      screen.getByRole("spinbutton", { name: "Maximum price" }),
    ).toHaveValue(150);
    expect(
      screen.getByRole("spinbutton", { name: "Minimum rating" }),
    ).toHaveValue(4);

    expect(
      screen.getByRole("checkbox", { name: "Preferred category rule" }),
    ).toBeChecked();

    expect(screen.getByText("Wireless Headphones")).toBeInTheDocument();
    expect(screen.getAllByText("Matched rules").length).toBeGreaterThan(0);
  });

  it("updates recommendations when the preferred category changes", () => {
    render(<App />);

    fireEvent.change(
      screen.getByRole("combobox", { name: "Preferred category" }),
      { target: { value: "Wearables" } },
    );

    const smartWatch = screen.getByRole("article", {
      name: "Smart Watch",
    });

    expect(smartWatch).toBeInTheDocument();
    expect(
      within(smartWatch).getByText("Preferred category"),
    ).toBeInTheDocument();
  });

  it("removes a rule's explanation when that rule is disabled", () => {
    render(<App />);

    fireEvent.click(
      screen.getByRole("checkbox", { name: "Preferred category rule" }),
    );

    const headphones = screen.getByRole("article", {
      name: "Wireless Headphones",
    });

    expect(
      within(headphones).queryByText("Preferred category"),
    ).not.toBeInTheDocument();

    expect(within(headphones).getByText("Maximum price")).toBeInTheDocument();
  });

  it("updates the recommendation score when a rule weight changes", () => {
    render(<App />);

    fireEvent.change(screen.getByLabelText("Preferred category weight"), {
      target: { value: "10" },
    });

    const headphones = screen.getByRole("article", {
      name: "Wireless Headphones",
    });

    expect(
      within(headphones).getByText("Recommendation score: 13"),
    ).toBeInTheDocument();
  });

  it("shows an empty state when no products match the configured signals", () => {
    render(<App />);

    fireEvent.change(
      screen.getByRole("combobox", { name: "Preferred category" }),
      { target: { value: "" } },
    );

    fireEvent.change(
      screen.getByRole("spinbutton", { name: "Maximum price" }),
      {
        target: { value: "0" },
      },
    );

    fireEvent.change(
      screen.getByRole("spinbutton", { name: "Minimum rating" }),
      {
        target: { value: "5.5" },
      },
    );

    expect(screen.getByRole("status")).toHaveTextContent(
      "No products match the enabled recommendation rules.",
    );

    expect(
      screen.queryByRole("article", { name: "Wireless Headphones" }),
    ).not.toBeInTheDocument();
  });
});
