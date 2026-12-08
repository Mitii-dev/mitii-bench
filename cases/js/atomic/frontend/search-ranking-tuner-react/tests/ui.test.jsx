import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import {
  App,
  calculateNdcg,
  evaluateRanking,
  rankDocuments,
} from "../src/App.jsx";

const sampleDocuments = [
  {
    id: "a",
    title: "Document A",
    text: 0.9,
    freshness: 0.2,
    popularity: 0.3,
    relevance: 3,
  },
  {
    id: "b",
    title: "Document B",
    text: 0.4,
    freshness: 0.9,
    popularity: 0.8,
    relevance: 1,
  },
  {
    id: "c",
    title: "Document C",
    text: 0.6,
    freshness: 0.5,
    popularity: 0.4,
    relevance: 2,
  },
];

describe("search ranking evaluation", () => {
  it("ranks documents using normalized weighted signals", () => {
    const results = rankDocuments(sampleDocuments, {
      text: 100,
      freshness: 0,
      popularity: 0,
    });

    expect(results.map((item) => item.id)).toEqual(["a", "c", "b"]);
    expect(results[0].score).toBeCloseTo(0.9);
  });

  it("changes ordering when ranking weights change", () => {
    const textRanking = rankDocuments(sampleDocuments, {
      text: 100,
      freshness: 0,
      popularity: 0,
    });

    const freshnessRanking = rankDocuments(sampleDocuments, {
      text: 0,
      freshness: 100,
      popularity: 0,
    });

    expect(textRanking[0].id).toBe("a");
    expect(freshnessRanking[0].id).toBe("b");
  });

  it("uses text relevance and then document ID to break score ties", () => {
    const documents = [
      { ...sampleDocuments[0], id: "z", text: 0.8 },
      { ...sampleDocuments[1], id: "b", text: 0.9 },
      { ...sampleDocuments[2], id: "a", text: 0.8 },
    ];

    const results = rankDocuments(documents, {
      text: 0,
      freshness: 0,
      popularity: 0,
    });

    expect(results.map((item) => item.id)).toEqual(["b", "a", "z"]);
  });

  it("returns zero scores when every weight is zero", () => {
    const results = rankDocuments(sampleDocuments, {
      text: 0,
      freshness: 0,
      popularity: 0,
    });

    expect(results.every((item) => item.score === 0)).toBe(true);
  });

  it("returns 1 for an ideal ranking", () => {
    const ideal = [...sampleDocuments].sort(
      (a, b) => b.relevance - a.relevance,
    );

    expect(calculateNdcg(ideal)).toBeCloseTo(1);
  });

  it("scores a worse ranking below an ideal ranking", () => {
    const ideal = [...sampleDocuments].sort(
      (a, b) => b.relevance - a.relevance,
    );
    const reversed = [...ideal].reverse();

    expect(calculateNdcg(reversed)).toBeLessThan(1);
  });

  it("returns zero when every relevance judgment is zero", () => {
    const documents = sampleDocuments.map((item) => ({
      ...item,
      relevance: 0,
    }));

    expect(calculateNdcg(documents)).toBe(0);
  });

  it("returns ranked results and their NDCG together", () => {
    const evaluation = evaluateRanking(sampleDocuments, {
      text: 60,
      freshness: 25,
      popularity: 15,
    });

    expect(evaluation.results).toHaveLength(3);
    expect(evaluation.ndcg).toBeGreaterThan(0);
    expect(evaluation.ndcg).toBeLessThanOrEqual(1);
  });
});

describe("Search Ranking Tuning Console", () => {
  it("renders the query selector, weight controls, and both rankings", () => {
    render(<App />);

    expect(screen.getByTestId("ranking-console")).toBeInTheDocument();
    expect(screen.getByTestId("query-selector")).toBeInTheDocument();
    expect(screen.getByTestId("text-weight")).toHaveValue(40);
    expect(screen.getByTestId("freshness-weight")).toHaveValue(40);
    expect(screen.getByTestId("popularity-weight")).toHaveValue(20);
    expect(screen.getByTestId("baseline-results")).toBeInTheDocument();
    expect(screen.getByTestId("tuned-results")).toBeInTheDocument();
  });

  it("displays per-query and aggregate NDCG metrics", () => {
    render(<App />);

    expect(screen.getByTestId("baseline-ndcg").textContent).toMatch(/%$/);
    expect(screen.getByTestId("tuned-ndcg").textContent).toMatch(/%$/);
    expect(screen.getByTestId("baseline-average-ndcg").textContent).toMatch(
      /%$/,
    );
    expect(screen.getByTestId("tuned-average-ndcg").textContent).toMatch(/%$/);
  });

  it("updates the tuned ordering when a weight changes", () => {
    render(<App />);

    const baselineBefore = screen.getByTestId("baseline-results").textContent;

    fireEvent.change(screen.getByTestId("text-weight"), {
      target: { value: "0" },
    });
    fireEvent.change(screen.getByTestId("freshness-weight"), {
      target: { value: "100" },
    });
    fireEvent.change(screen.getByTestId("popularity-weight"), {
      target: { value: "0" },
    });

    const tuned = within(screen.getByTestId("tuned-results"));
    expect(tuned.getAllByRole("listitem")[0]).toHaveTextContent(
      "Affordable Bluetooth Earbuds",
    );

    expect(screen.getByTestId("baseline-results").textContent).toBe(
      baselineBefore,
    );
  });

  it("updates both result lists when the selected query changes", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("query-selector"), {
      target: { value: "running-shoes" },
    });

    expect(
      within(screen.getByTestId("baseline-results")).getByText(
        "Lightweight Road Running Shoes",
      ),
    ).toBeInTheDocument();

    expect(
      within(screen.getByTestId("tuned-results")).getByText(
        "Trail Running Shoes for Beginners",
      ),
    ).toBeInTheDocument();
  });

  it("clamps negative weights to zero", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("text-weight"), {
      target: { value: "-10" },
    });

    expect(screen.getByTestId("text-weight")).toHaveValue(0);
  });

  it("clamps weights above 100", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("popularity-weight"), {
      target: { value: "150" },
    });

    expect(screen.getByTestId("popularity-weight")).toHaveValue(100);
  });
});
