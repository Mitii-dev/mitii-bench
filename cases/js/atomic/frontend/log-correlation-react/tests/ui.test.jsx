import { afterEach, describe, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { App } from "../src/App.jsx";

afterEach(() => {
  cleanup();
});
const records = [
  {
    timestamp: "2026-11-29T10:00:00.000Z",
    trace_id: "trace-a",
    span_id: "root",
    parent_span_id: null,
    service_name: "gateway",
    name: "GET /items",
    duration_ms: 100,
    level: "INFO",
    message: "Request started",
  },
  {
    timestamp: "2026-11-29T10:00:00.010Z",
    trace_id: "trace-a",
    span_id: "child",
    parent_span_id: "root",
    service_name: "item-service",
    name: "load-items",
    duration_ms: 50,
    level: "DEBUG",
    message: "Items loaded",
  },
  {
    timestamp: "2026-11-29T10:01:00.000Z",
    trace_id: "trace-b",
    span_id: "root",
    parent_span_id: null,
    service_name: "gateway",
    name: "POST /users",
    duration_ms: 80,
    level: "INFO",
    message: "User request",
  },
];

function jsonl(data) {
  return data.map((record) => JSON.stringify(record)).join("\n");
}

function enterRecords(value) {
  fireEvent.change(screen.getByTestId("trace-input"), {
    target: { value },
  });
  fireEvent.click(screen.getByTestId("analyze-traces"));
}

describe("Distributed Trace Correlation", () => {
  it("loads sample traces and displays trace summaries", () => {
    render(<App />);

    expect(
      screen.getByTestId("distributed-trace-inspector"),
    ).toBeInTheDocument();
    expect(screen.getByTestId("trace-count")).toHaveTextContent(
      "2 trace(s) found",
    );
    expect(screen.getByTestId("trace-list")).toBeInTheDocument();
    expect(screen.getByTestId("trace-flow")).toBeInTheDocument();
  });

  it("builds a parent-child request flow for the selected trace", () => {
    render(<App />);

    enterRecords(jsonl(records));

    const traceList = screen.getByTestId("trace-list");
    fireEvent.click(
      within(traceList).getByRole("button", { name: /trace-a/i }),
    );

    const flow = screen.getByTestId("trace-flow");
    expect(within(flow).getAllByTestId("trace-flow-node")).toHaveLength(2);
    expect(within(flow).getByText("GET /items")).toBeInTheDocument();
    expect(within(flow).getByText("load-items")).toBeInTheDocument();
  });

  it("allows the user to switch between traces", () => {
    render(<App />);

    enterRecords(jsonl(records));

    const traceList = screen.getByTestId("trace-list");
    fireEvent.click(
      within(traceList).getByRole("button", { name: /trace-a/i }),
    );
    expect(screen.getByTestId("selected-trace-id")).toHaveTextContent(
      "trace-a",
    );

    fireEvent.click(
      within(traceList).getByRole("button", { name: /trace-b/i }),
    );
    expect(screen.getByTestId("selected-trace-id")).toHaveTextContent(
      "trace-b",
    );
    expect(screen.getByTestId("trace-flow")).toHaveTextContent("POST /users");
  });

  it("filters correlated logs without removing flow nodes", () => {
    render(<App />);

    enterRecords(jsonl(records));

    const traceList = screen.getByTestId("trace-list");
    fireEvent.click(
      within(traceList).getByRole("button", { name: /trace-a/i }),
    );

    const flow = screen.getByTestId("trace-flow");
    const initialNodes = within(flow).getAllByTestId("trace-flow-node").length;

    fireEvent.change(screen.getByTestId("log-filter"), {
      target: { value: "Items loaded" },
    });

    expect(
      within(screen.getByTestId("correlated-logs")).getAllByTestId("log-entry"),
    ).toHaveLength(1);

    expect(
      within(screen.getByTestId("trace-flow")).getAllByTestId(
        "trace-flow-node",
      ),
    ).toHaveLength(initialNodes);
  });

  it("reports malformed JSON with the correct line number", () => {
    render(<App />);

    enterRecords(`${JSON.stringify(records[0])}\n{invalid json}`);

    expect(screen.getByTestId("parse-error")).toHaveTextContent(
      "Line 2: invalid JSON",
    );

    expect(screen.getByTestId("trace-count")).toHaveTextContent(
      "0 trace(s) found",
    );
  });

  it("rejects duplicate span IDs within the same trace", () => {
    render(<App />);

    const duplicate = [records[0], { ...records[1], span_id: "root" }];

    enterRecords(jsonl(duplicate));

    expect(screen.getByTestId("parse-error")).toHaveTextContent(
      'duplicate span_id "root" in trace "trace-a"',
    );
  });

  it("allows the same span ID in different traces", () => {
    render(<App />);

    enterRecords(jsonl(records));

    expect(screen.queryByTestId("parse-error")).not.toBeInTheDocument();
    expect(screen.getByTestId("trace-count")).toHaveTextContent(
      "2 trace(s) found",
    );
  });

  it("shows spans whose parent does not exist as unlinked", () => {
    render(<App />);

    const orphan = {
      ...records[1],
      parent_span_id: "missing-parent",
    };

    enterRecords(jsonl([records[0], orphan]));

    expect(screen.getByTestId("unlinked-spans")).toHaveTextContent(
      "load-items",
    );
    expect(screen.getByTestId("trace-flow")).toHaveTextContent("GET /items");
  });

  it("does not crash when spans contain cyclic parent references", () => {
    render(<App />);

    const cycle = [
      { ...records[0], span_id: "span-a", parent_span_id: "span-b" },
      { ...records[1], span_id: "span-b", parent_span_id: "span-a" },
    ];

    enterRecords(jsonl(cycle));

    expect(screen.queryByTestId("parse-error")).not.toBeInTheDocument();
    expect(screen.getByTestId("unlinked-spans")).toBeInTheDocument();
    expect(screen.getByTestId("trace-flow")).toBeInTheDocument();
  });
});
