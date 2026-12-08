import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import {
  App,
  aggregateMetrics,
  calculateDcg,
  evaluateRetrieval,
  uniqueRankedIds,
} from "../src/App.jsx";

const judgments = [
  { id: "a", title: "Relevant A", grade: 3 },
  { id: "b", title: "Relevant B", grade: 2 },
  { id: "c", title: "Partially relevant C", grade: 1 },
  { id: "d", title: "Irrelevant D", grade: 0 },
];

describe("retrieval metric calculations", () => {
  it("calculates DCG using graded gain and logarithmic discount", () => {
    const expected = 7 / Math.log2(2) + 3 / Math.log2(3) + 1 / Math.log2(4);

    expect(calculateDcg([3, 2, 1])).toBeCloseTo(expected);
  });

  it("calculates precision, recall, and F1 at the requested cutoff", () => {
    const result = evaluateRetrieval(judgments, ["a", "d", "b", "c"], 3);

    expect(result.precision).toBeCloseTo(2 / 3);
    expect(result.recall).toBe(1);
    expect(result.f1).toBeCloseTo(0.8);
  });

  it("keeps k as the precision denominator when fewer results exist", () => {
    const result = evaluateRetrieval(judgments, ["a"], 5);

    expect(result.precision).toBeCloseTo(1 / 5);
  });

  it("calculates reciprocal rank of the first relevant result", () => {
    const result = evaluateRetrieval(judgments, ["d", "c", "b", "a"], 4);

    expect(result.mrr).toBeCloseTo(1 / 3);
  });

  it("calculates MAP using the total relevant judged documents as denominator", () => {
    const result = evaluateRetrieval(judgments, ["a", "d", "b", "c"], 4);

    expect(result.map).toBeCloseTo((1 + 2 / 3) / 2);
  });

  it("calculates NDCG using graded relevance judgments", () => {
    const ideal = evaluateRetrieval(judgments, ["a", "b", "c", "d"], 4);

    const reversed = evaluateRetrieval(judgments, ["d", "c", "b", "a"], 4);

    expect(ideal.ndcg).toBeCloseTo(1);
    expect(reversed.ndcg).toBeLessThan(ideal.ndcg);
  });

  it("treats unjudged retrieved documents as non-relevant", () => {
    const result = evaluateRetrieval(judgments, ["unknown", "a"], 2);

    expect(result.results[0]).toMatchObject({
      id: "unknown",
      grade: 0,
      judged: false,
    });
    expect(result.precision).toBeCloseTo(1 / 2);
    expect(result.recall).toBeCloseTo(1 / 2);
  });

  it("returns zero metrics when there are no relevant judgments", () => {
    const noRelevant = [
      { id: "x", title: "Low relevance", grade: 1 },
      { id: "y", title: "Irrelevant", grade: 0 },
    ];

    const result = evaluateRetrieval(noRelevant, ["x", "y"], 2);

    expect(result.recall).toBe(0);
    expect(result.f1).toBe(0);
    expect(result.mrr).toBe(0);
    expect(result.map).toBe(0);
    expect(result.ndcg).toBe(0);
  });

  it("ignores duplicate document IDs after their first occurrence", () => {
    expect(uniqueRankedIds(["a", "b", "a", "c", "b"])).toEqual(["a", "b", "c"]);

    const result = evaluateRetrieval(judgments, ["a", "a", "b"], 3);

    expect(result.results.map((item) => item.id)).toEqual(["a", "b"]);
    expect(result.relevantRetrieved).toBe(2);
    expect(result.precision).toBeCloseTo(2 / 3);
  });

  it("clamps the cutoff to the supported range", () => {
    const low = evaluateRetrieval(judgments, ["a", "b"], 0);
    const high = evaluateRetrieval(judgments, ["a", "b"], 99);

    expect(low.cutoff).toBe(1);
    expect(high.cutoff).toBe(10);
  });

  it("calculates macro averages across queries", () => {
    const queries = [
      {
        judgments,
        systems: { systemA: ["a", "b"] },
      },
      {
        judgments: [
          { id: "x", title: "Relevant X", grade: 3 },
          { id: "y", title: "Irrelevant Y", grade: 0 },
        ],
        systems: { systemA: ["y", "x"] },
      },
    ];

    const aggregate = aggregateMetrics(queries, "systemA", 2);
    const first = evaluateRetrieval(judgments, ["a", "b"], 2);
    const second = evaluateRetrieval(queries[1].judgments, ["y", "x"], 2);

    expect(aggregate.queryCount).toBe(2);
    expect(aggregate.precision).toBeCloseTo(
      (first.precision + second.precision) / 2,
    );
    expect(aggregate.ndcg).toBeCloseTo((first.ndcg + second.ndcg) / 2);
  });

  it("returns zero aggregate values for an empty query collection", () => {
    const aggregate = aggregateMetrics([], "systemA", 5);

    expect(aggregate.queryCount).toBe(0);
    expect(aggregate.precision).toBe(0);
    expect(aggregate.ndcg).toBe(0);
  });
});

describe("Semantic Search Evaluation Workbench", () => {
  it("renders query and cutoff controls with both retrieval systems", () => {
    render(<App />);

    expect(screen.getByTestId("semantic-search-workbench")).toBeInTheDocument();

    expect(screen.getByTestId("query-selector")).toBeInTheDocument();
    expect(screen.getByTestId("cutoff-selector")).toHaveValue("5");

    expect(screen.getByTestId("system-a-results")).toBeInTheDocument();
    expect(screen.getByTestId("system-b-results")).toBeInTheDocument();
  });

  it("renders all six metrics for both systems", () => {
    render(<App />);

    for (const metric of ["precision", "recall", "f1", "mrr", "map", "ndcg"]) {
      expect(screen.getByTestId(`system-a-${metric}`)).toBeInTheDocument();

      expect(screen.getByTestId(`system-b-${metric}`)).toBeInTheDocument();
    }
  });

  it("updates the query comparison when a different query is selected", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("query-selector"), {
      target: { value: "q2" },
    });

    expect(
      screen.getByText("best practices for securing a REST API"),
    ).toBeInTheDocument();

    expect(
      within(screen.getByTestId("system-a-results")).getByText(
        "REST API versioning strategies",
      ),
    ).toBeInTheDocument();
  });

  it("updates per-query and aggregate metrics when cutoff changes", () => {
    render(<App />);

    const initialPrecision =
      screen.getByTestId("system-a-precision").textContent;

    fireEvent.change(screen.getByTestId("cutoff-selector"), {
      target: { value: "1" },
    });

    expect(screen.getByTestId("cutoff-selector")).toHaveValue("1");
    expect(
      screen.getByTestId("system-a-results").querySelectorAll("li"),
    ).toHaveLength(1);

    expect(screen.getByTestId("system-a-precision").textContent).not.toBe(
      initialPrecision,
    );
  });

  it("shows the per-query comparison table and aggregate metrics", () => {
    render(<App />);

    expect(screen.getByTestId("per-query-comparison")).toBeInTheDocument();

    expect(screen.getByTestId("aggregate-metrics")).toBeInTheDocument();

    expect(screen.getByTestId("aggregate-a-ndcg")).toBeInTheDocument();

    expect(screen.getByTestId("aggregate-b-map")).toBeInTheDocument();
  });
});
