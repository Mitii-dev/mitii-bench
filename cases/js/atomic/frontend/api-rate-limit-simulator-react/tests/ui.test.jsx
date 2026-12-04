import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App, DEFAULT_CONFIG, simulateRateLimits } from "../src/App.jsx";

afterEach(() => {
  cleanup();
});

describe("simulateRateLimits", () => {
  it("returns results for all three algorithms", () => {
    const result = simulateRateLimits(DEFAULT_CONFIG);

    expect(result).toHaveProperty("fixedWindow");
    expect(result).toHaveProperty("slidingWindow");
    expect(result).toHaveProperty("tokenBucket");
  });

  it("generates deterministic request timestamps", () => {
    const result = simulateRateLimits({
      requestCount: 3,
      requestIntervalMs: 250,
      rateLimit: 2,
      windowDurationMs: 1000,
      bucketCapacity: 2,
      refillRatePerSecond: 1,
    });

    expect(
      result.fixedWindow.requests.map((request) => request.timestamp),
    ).toEqual([0, 250, 500]);

    expect(result.slidingWindow.requests.map((request) => request.id)).toEqual([
      "request-1",
      "request-2",
      "request-3",
    ]);
  });

  it("applies the fixed-window limit and resets at the next boundary", () => {
    const result = simulateRateLimits({
      requestCount: 6,
      requestIntervalMs: 200,
      rateLimit: 2,
      windowDurationMs: 1000,
      bucketCapacity: 2,
      refillRatePerSecond: 1,
    });

    const requests = result.fixedWindow.requests;

    expect(requests.map((request) => request.allowed)).toEqual([
      true,
      true,
      false,
      false,
      false,
      true,
    ]);

    expect(result.fixedWindow.accepted).toBe(3);
    expect(result.fixedWindow.rejected).toBe(3);
    expect(requests[2].reason).toContain("limit reached");
  });

  it("enforces the rolling limit in a sliding window", () => {
    const result = simulateRateLimits({
      requestCount: 6,
      requestIntervalMs: 200,
      rateLimit: 2,
      windowDurationMs: 1000,
      bucketCapacity: 2,
      refillRatePerSecond: 1,
    });

    const requests = result.slidingWindow.requests;

    expect(requests.map((request) => request.allowed)).toEqual([
      true,
      true,
      false,
      false,
      false,
      true,
    ]);

    expect(result.slidingWindow.accepted).toBe(3);
    expect(result.slidingWindow.rejected).toBe(3);
  });

  it("refills tokens based on elapsed time", () => {
    const result = simulateRateLimits({
      requestCount: 5,
      requestIntervalMs: 500,
      rateLimit: 2,
      windowDurationMs: 1000,
      bucketCapacity: 2,
      refillRatePerSecond: 1,
    });

    expect(
      result.tokenBucket.requests.map((request) => request.allowed),
    ).toEqual([true, true, true, false, true]);

    expect(result.tokenBucket.accepted).toBe(4);
    expect(result.tokenBucket.rejected).toBe(1);
    expect(result.tokenBucket.requests[3].reason).toContain(
      "insufficient tokens",
    );
  });

  it("does not allow the token bucket to exceed its capacity", () => {
    const result = simulateRateLimits({
      requestCount: 3,
      requestIntervalMs: 10000,
      rateLimit: 1,
      windowDurationMs: 1000,
      bucketCapacity: 2,
      refillRatePerSecond: 10,
    });

    expect(
      result.tokenBucket.requests.every((request) => request.allowed),
    ).toBe(true);
    expect(result.tokenBucket.accepted).toBe(3);
  });

  it("calculates acceptance percentages correctly", () => {
    const result = simulateRateLimits({
      requestCount: 4,
      requestIntervalMs: 100,
      rateLimit: 2,
      windowDurationMs: 1000,
      bucketCapacity: 2,
      refillRatePerSecond: 1,
    });

    expect(result.fixedWindow.acceptanceRate).toBe(50);
    expect(result.slidingWindow.acceptanceRate).toBe(50);
    expect(result.tokenBucket.acceptanceRate).toBe(50);
  });

  it("returns a result for every generated request", () => {
    const result = simulateRateLimits({
      requestCount: 10,
      requestIntervalMs: 100,
      rateLimit: 3,
      windowDurationMs: 500,
      bucketCapacity: 2,
      refillRatePerSecond: 1,
    });

    for (const algorithm of Object.values(result)) {
      expect(algorithm.requests).toHaveLength(10);

      for (const request of algorithm.requests) {
        expect(request).toHaveProperty("id");
        expect(request).toHaveProperty("timestamp");
        expect(request).toHaveProperty("allowed");
        expect(request).toHaveProperty("reason");
        expect(typeof request.allowed).toBe("boolean");
        expect(typeof request.reason).toBe("string");
      }
    }
  });

  it("keeps all algorithm results consistent with their metrics", () => {
    const result = simulateRateLimits(DEFAULT_CONFIG);

    for (const algorithm of Object.values(result)) {
      expect(algorithm.totalRequests).toBe(DEFAULT_CONFIG.requestCount);
      expect(algorithm.accepted + algorithm.rejected).toBe(
        algorithm.totalRequests,
      );
      expect(algorithm.accepted).toBe(
        algorithm.requests.filter((request) => request.allowed).length,
      );
      expect(algorithm.rejected).toBe(
        algorithm.requests.filter((request) => !request.allowed).length,
      );
    }
  });

  it("does not mutate the supplied configuration", () => {
    const config = {
      requestCount: 5,
      requestIntervalMs: 100,
      rateLimit: 2,
      windowDurationMs: 1000,
      bucketCapacity: 2,
      refillRatePerSecond: 1,
    };

    const original = { ...config };

    simulateRateLimits(config);

    expect(config).toEqual(original);
  });

  it("rejects invalid configuration values", () => {
    expect(() =>
      simulateRateLimits({
        ...DEFAULT_CONFIG,
        requestCount: 0,
      }),
    ).toThrow();

    expect(() =>
      simulateRateLimits({
        ...DEFAULT_CONFIG,
        requestIntervalMs: -1,
      }),
    ).toThrow();

    expect(() =>
      simulateRateLimits({
        ...DEFAULT_CONFIG,
        rateLimit: 0,
      }),
    ).toThrow();

    expect(() =>
      simulateRateLimits({
        ...DEFAULT_CONFIG,
        refillRatePerSecond: 0,
      }),
    ).toThrow();
  });

  it("rejects request counts above the supported maximum", () => {
    expect(() =>
      simulateRateLimits({
        ...DEFAULT_CONFIG,
        requestCount: 1001,
      }),
    ).toThrow();
  });
});

describe("API Rate Limit Simulator", () => {
  it("renders all configuration controls", () => {
    render(<App />);

    expect(screen.getByTestId("api-rate-limit-simulator")).toBeInTheDocument();
    expect(screen.getByTestId("request-count")).toBeInTheDocument();
    expect(screen.getByTestId("request-interval")).toBeInTheDocument();
    expect(screen.getByTestId("rate-limit")).toBeInTheDocument();
    expect(screen.getByTestId("window-duration")).toBeInTheDocument();
    expect(screen.getByTestId("bucket-capacity")).toBeInTheDocument();
    expect(screen.getByTestId("refill-rate")).toBeInTheDocument();
    expect(screen.getByTestId("simulate-button")).toBeInTheDocument();
    expect(screen.getByTestId("reset-button")).toBeInTheDocument();
  });

  it("shows the initial empty state before simulation", () => {
    render(<App />);

    expect(screen.getByTestId("simulation-empty-state")).toBeInTheDocument();
    expect(screen.queryByTestId("simulation-results")).not.toBeInTheDocument();
  });

  it("runs all three simulations and displays their results", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("simulate-button"));

    expect(screen.getByTestId("simulation-results")).toBeInTheDocument();
    expect(screen.getByTestId("fixed-window-results")).toBeInTheDocument();
    expect(screen.getByTestId("sliding-window-results")).toBeInTheDocument();
    expect(screen.getByTestId("token-bucket-results")).toBeInTheDocument();
  });

  it("displays accepted and rejected metrics for each algorithm", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.clear(screen.getByTestId("request-count"));
    await user.type(screen.getByTestId("request-count"), "6");

    await user.clear(screen.getByTestId("request-interval"));
    await user.type(screen.getByTestId("request-interval"), "200");

    await user.clear(screen.getByTestId("rate-limit"));
    await user.type(screen.getByTestId("rate-limit"), "2");

    await user.clear(screen.getByTestId("window-duration"));
    await user.type(screen.getByTestId("window-duration"), "1000");

    await user.click(screen.getByTestId("simulate-button"));

    const fixed = within(screen.getByTestId("fixed-window-results"));

    expect(fixed.getByTestId("accepted-count")).toHaveTextContent("3");
    expect(fixed.getByTestId("rejected-count")).toHaveTextContent("3");
    expect(fixed.getByTestId("acceptance-rate")).toHaveTextContent("50.0%");
  });

  it("displays request-level accepted and rejected statuses", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("simulate-button"));

    const requestResults = within(
      screen.getByTestId("fixed-window-results"),
    ).getByTestId("request-results");

    expect(requestResults).toHaveTextContent("request-1");
    expect(requestResults).toHaveTextContent("ACCEPTED");
    expect(requestResults).toHaveTextContent("REJECTED");
  });

  it("updates results when the configuration is changed and simulated again", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("simulate-button"));

    expect(screen.getByTestId("fixed-window-results")).toBeInTheDocument();

    await user.clear(screen.getByTestId("request-count"));
    await user.type(screen.getByTestId("request-count"), "3");
    await user.click(screen.getByTestId("simulate-button"));

    const fixed = within(screen.getByTestId("fixed-window-results"));

    expect(fixed.getByTestId("accepted-count")).toHaveTextContent("3");
    expect(fixed.getByTestId("rejected-count")).toHaveTextContent("0");
  });

  it("clears results and restores default configuration on reset", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.clear(screen.getByTestId("request-count"));
    await user.type(screen.getByTestId("request-count"), "3");
    await user.click(screen.getByTestId("simulate-button"));

    expect(screen.getByTestId("simulation-results")).toBeInTheDocument();

    await user.click(screen.getByTestId("reset-button"));

    expect(screen.queryByTestId("simulation-results")).not.toBeInTheDocument();
    expect(screen.getByTestId("simulation-empty-state")).toBeInTheDocument();
    expect(screen.getByTestId("request-count")).toHaveValue(20);
    expect(screen.getByTestId("request-interval")).toHaveValue(100);
  });

  it("reports invalid configuration instead of displaying misleading results", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.clear(screen.getByTestId("request-count"));
    await user.click(screen.getByTestId("simulate-button"));

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.queryByTestId("simulation-results")).not.toBeInTheDocument();
  });

  it("clears previous results when a configuration value changes", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("simulate-button"));

    expect(screen.getByTestId("simulation-results")).toBeInTheDocument();

    await user.clear(screen.getByTestId("request-count"));
    await user.type(screen.getByTestId("request-count"), "10");

    expect(screen.queryByTestId("simulation-results")).not.toBeInTheDocument();
    expect(screen.getByTestId("simulation-empty-state")).toBeInTheDocument();
  });
});
