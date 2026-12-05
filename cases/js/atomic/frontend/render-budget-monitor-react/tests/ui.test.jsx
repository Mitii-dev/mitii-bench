import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { App, createRenderBudgetMonitor } from "../src/App.jsx";

afterEach(() => {
  cleanup();
});

describe("Render budget monitor API", () => {
  it("creates records using configured budgets", () => {
    const monitor = createRenderBudgetMonitor({ Header: 5 });

    expect(monitor.getComponent("Header")).toEqual({
      name: "Header",
      renderCount: 0,
      budget: 5,
      status: "within-budget",
    });
  });

  it("uses the default budget for unconfigured components", () => {
    const monitor = createRenderBudgetMonitor();

    monitor.recordRender("Header", 1);

    expect(monitor.getComponent("Header").budget).toBe(3);
  });

  it("records render counts and flags budget overruns", () => {
    const monitor = createRenderBudgetMonitor({ Header: 2 });

    monitor.recordRender("Header", 3);

    expect(monitor.getComponent("Header")).toEqual({
      name: "Header",
      renderCount: 3,
      budget: 2,
      status: "over-budget",
    });
  });

  it("recalculates status when a budget changes", () => {
    const monitor = createRenderBudgetMonitor({ Header: 5 });

    monitor.recordRender("Header", 4);
    monitor.setBudget("Header", 3);

    expect(monitor.getComponent("Header").status).toBe("over-budget");

    monitor.setBudget("Header", 4);

    expect(monitor.getComponent("Header").status).toBe("within-budget");
  });

  it("notifies subscribers when records change", () => {
    const monitor = createRenderBudgetMonitor();
    const subscriber = vi.fn();

    const unsubscribe = monitor.subscribe(subscriber);

    monitor.recordRender("Header", 1);
    monitor.setBudget("Header", 2);

    expect(subscriber).toHaveBeenCalledTimes(2);

    expect(unsubscribe()).toBe(true);
    expect(unsubscribe()).toBe(false);

    monitor.recordRender("Header", 2);

    expect(subscriber).toHaveBeenCalledTimes(2);
  });

  it("returns a stable snapshot until data changes", () => {
    const monitor = createRenderBudgetMonitor();

    const first = monitor.getSnapshot();
    const second = monitor.getSnapshot();

    expect(first).toBe(second);

    monitor.recordRender("Header", 1);

    expect(monitor.getSnapshot()).not.toBe(first);
  });

  it("returns independent component records", () => {
    const monitor = createRenderBudgetMonitor();

    monitor.recordRender("Header", 2);

    const record = monitor.getComponent("Header");
    record.renderCount = 100;

    expect(monitor.getComponent("Header").renderCount).toBe(2);
  });

  it("resets counts without changing configured budgets", () => {
    const monitor = createRenderBudgetMonitor({ Header: 5 });

    monitor.recordRender("Header", 7);
    monitor.reset();

    expect(monitor.getComponent("Header")).toEqual({
      name: "Header",
      renderCount: 0,
      budget: 5,
      status: "within-budget",
    });
  });

  it("validates component names, counts, and budgets", () => {
    const monitor = createRenderBudgetMonitor();

    expect(() => monitor.recordRender("", 1)).toThrow(TypeError);
    expect(() => monitor.recordRender("Header", -1)).toThrow(RangeError);
    expect(() => monitor.recordRender("Header", 1.5)).toThrow(RangeError);
    expect(() => monitor.setBudget("Header", 0)).toThrow(RangeError);
    expect(() => monitor.setBudget("Header", -1)).toThrow(RangeError);
    expect(() => monitor.setBudget("Header", 2.5)).toThrow(RangeError);
    expect(() => monitor.getComponent(" ")).toThrow(TypeError);
  });

  it("rejects invalid initial budget configuration", () => {
    expect(() => createRenderBudgetMonitor(null)).toThrow(TypeError);
    expect(() => createRenderBudgetMonitor({ Header: 0 })).toThrow(RangeError);
  });
});

describe("Render Budget Monitor UI", () => {
  it("renders all monitored components and their initial counts", async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId("render-count-Header")).toHaveTextContent("1");
      expect(screen.getByTestId("render-count-Sidebar")).toHaveTextContent("1");
      expect(screen.getByTestId("render-count-ActivityFeed")).toHaveTextContent(
        "1",
      );
    });

    expect(screen.getByTestId("render-budget-monitor")).toBeInTheDocument();
    expect(screen.getByTestId("render-Header")).toBeInTheDocument();
    expect(screen.getByTestId("render-Sidebar")).toBeInTheDocument();
    expect(screen.getByTestId("render-ActivityFeed")).toBeInTheDocument();
  });

  it("tracks renders independently for each component", async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId("render-count-Header")).toHaveTextContent("1");
    });

    fireEvent.click(screen.getByTestId("render-Header"));

    await waitFor(() => {
      expect(screen.getByTestId("render-count-Header")).toHaveTextContent("2");
    });

    expect(screen.getByTestId("render-count-Sidebar")).toHaveTextContent("1");
    expect(screen.getByTestId("render-count-ActivityFeed")).toHaveTextContent(
      "1",
    );
  });

  it("flags a component after it exceeds its budget", async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId("render-count-Header")).toHaveTextContent("1");
    });

    fireEvent.change(screen.getByTestId("budget-input-Header"), {
      target: { value: "1" },
    });

    expect(screen.getByTestId("budget-status-Header")).toHaveTextContent(
      "Within budget",
    );

    fireEvent.click(screen.getByTestId("render-Header"));

    await waitFor(() => {
      expect(screen.getByTestId("render-count-Header")).toHaveTextContent("2");
      expect(screen.getByTestId("budget-status-Header")).toHaveTextContent(
        "Over budget",
      );
    });
  });

  it("updates the status immediately when the budget changes", async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId("render-count-Header")).toHaveTextContent("1");
    });

    fireEvent.click(screen.getByTestId("render-Header"));

    await waitFor(() => {
      expect(screen.getByTestId("render-count-Header")).toHaveTextContent("2");
    });

    fireEvent.change(screen.getByTestId("budget-input-Header"), {
      target: { value: "1" },
    });

    expect(screen.getByTestId("budget-status-Header")).toHaveTextContent(
      "Over budget",
    );
  });

  it("does not change other components when one budget is updated", async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId("render-count-Header")).toHaveTextContent("1");
    });

    fireEvent.change(screen.getByTestId("budget-input-Header"), {
      target: { value: "8" },
    });

    expect(screen.getByTestId("budget-input-Header")).toHaveValue(8);
    expect(screen.getByTestId("budget-input-Sidebar")).toHaveValue(3);
    expect(screen.getByTestId("budget-input-ActivityFeed")).toHaveValue(3);
  });

  it("resets counts and starts fresh component measurements", async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId("render-count-Header")).toHaveTextContent("1");
    });

    fireEvent.click(screen.getByTestId("render-Header"));
    fireEvent.click(screen.getByTestId("render-Header"));

    await waitFor(() => {
      expect(screen.getByTestId("render-count-Header")).toHaveTextContent("3");
    });

    fireEvent.change(screen.getByTestId("budget-input-Header"), {
      target: { value: "2" },
    });

    fireEvent.click(screen.getByTestId("reset-render-monitor"));

    await waitFor(() => {
      expect(screen.getByTestId("render-count-Header")).toHaveTextContent("1");
    });

    expect(screen.getByTestId("budget-input-Header")).toHaveValue(2);
    expect(screen.getByTestId("budget-status-Header")).toHaveTextContent(
      "Within budget",
    );
  });
});
