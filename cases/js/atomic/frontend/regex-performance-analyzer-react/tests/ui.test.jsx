import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function installWorkerMock({ respond = true } = {}) {
  class MockWorker {
    constructor() {
      this.onmessage = null;
      this.onerror = null;
      this.terminated = false;
      MockWorker.instance = this;
    }

    postMessage(payload) {
      this.payload = payload;

      if (respond) {
        this.onmessage?.({
          data: {
            status: "completed",
            results: payload.lengths.map((length) => ({
              length,
              duration: 0.25,
            })),
          },
        });
      }
    }

    terminate() {
      this.terminated = true;
    }
  }

  vi.stubGlobal("Worker", MockWorker);
  vi.stubGlobal("URL", {
    createObjectURL: vi.fn(() => "blob:regex-worker"),
    revokeObjectURL: vi.fn(),
  });

  return MockWorker;
}

describe("regex performance analyzer", () => {
  it("renders the analyzer with default configuration", () => {
    render(<App />);

    expect(screen.getByTestId("regex-analyzer")).toBeInTheDocument();
    expect(screen.getByTestId("regex-pattern")).toHaveValue("^(a+)+$");
    expect(screen.getByTestId("regex-flags")).toHaveValue("");
    expect(screen.getByTestId("adversarial-seed")).toHaveValue("a");
  });

  it("detects nested quantifiers as high risk", async () => {
    installWorkerMock();
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("analyze-regex"));

    expect(screen.getByTestId("risk-level")).toHaveTextContent("High risk");
    expect(screen.getByTestId("risk-reason")).toHaveTextContent(
      "Nested quantifiers",
    );
    expect(screen.getByTestId("analysis-disclaimer")).toBeInTheDocument();
  });

  it("detects quantified alternations as high risk", async () => {
    installWorkerMock();
    const user = userEvent.setup();
    render(<App />);

    await user.clear(screen.getByTestId("regex-pattern"));
    await user.type(screen.getByTestId("regex-pattern"), "^(a|aa)+$");
    await user.click(screen.getByTestId("analyze-regex"));

    expect(screen.getByTestId("risk-level")).toHaveTextContent("High risk");
    expect(screen.getByTestId("risk-reason")).toHaveTextContent(
      "overlapping branches",
    );
  });

  it("reports low risk when no recognized risky structure is detected", async () => {
    installWorkerMock();
    const user = userEvent.setup();
    render(<App />);

    await user.clear(screen.getByTestId("regex-pattern"));
    await user.type(screen.getByTestId("regex-pattern"), "^hello$");
    await user.click(screen.getByTestId("analyze-regex"));

    expect(screen.getByTestId("risk-level")).toHaveTextContent("Low risk");
  });

  it("rejects an invalid regular expression without starting a worker", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.clear(screen.getByTestId("regex-pattern"));
    await user.type(screen.getByTestId("regex-pattern"), "(");
    await user.click(screen.getByTestId("analyze-regex"));

    expect(screen.getByTestId("pattern-error")).toBeInTheDocument();
    expect(screen.queryByTestId("risk-level")).not.toBeInTheDocument();
    expect(screen.queryByTestId("analysis-results")).not.toBeInTheDocument();
  });

  it("sends adversarial input configuration to the isolated worker", async () => {
    const MockWorker = installWorkerMock();
    const user = userEvent.setup();
    render(<App />);

    await user.clear(screen.getByTestId("adversarial-seed"));
    await user.type(screen.getByTestId("adversarial-seed"), "x");
    await user.click(screen.getByTestId("analyze-regex"));

    expect(MockWorker.instance.payload).toEqual({
      source: "^(a+)+$",
      flags: "",
      seed: "x",
      lengths: [8, 12, 16, 20, 24, 28, 32, 36],
    });
  });

  it("renders execution measurements returned by the worker", async () => {
    installWorkerMock();
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("analyze-regex"));

    expect(screen.getAllByTestId("test-result")).toHaveLength(8);
    expect(screen.getAllByTestId("tested-length")[0]).toHaveTextContent("8");
    expect(screen.getAllByTestId("execution-time")[0]).toHaveTextContent(
      "0.25 ms",
    );
  });

  it("reports a timeout and terminates an unresponsive worker", async () => {
    vi.useFakeTimers();
    const MockWorker = installWorkerMock({ respond: false });
    render(<App />);

    fireEvent.click(screen.getByTestId("analyze-regex"));

    expect(screen.getByRole("status")).toHaveTextContent(
      "Testing patterns in an isolated worker",
    );

    await vi.advanceTimersByTimeAsync(1200);

    expect(screen.getByTestId("test-timeout")).toHaveTextContent(
      "Execution timed out",
    );
    expect(MockWorker.instance.terminated).toBe(true);
  });

  it("does not execute regexes when Web Workers are unavailable", async () => {
    vi.stubGlobal("Worker", undefined);
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("analyze-regex"));

    expect(screen.getByTestId("analysis-error")).toHaveTextContent(
      "Web Workers are not supported",
    );
    expect(screen.queryByTestId("analysis-results")).not.toBeInTheDocument();
  });

  it("rejects an empty adversarial seed", async () => {
    installWorkerMock();
    const user = userEvent.setup();
    render(<App />);

    await user.clear(screen.getByTestId("adversarial-seed"));
    await user.click(screen.getByTestId("analyze-regex"));

    expect(screen.getByTestId("analysis-error")).toHaveTextContent(
      "Enter a seed",
    );
  });
});
