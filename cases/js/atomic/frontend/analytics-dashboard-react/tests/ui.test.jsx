import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState({}, "", "/");
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.history.replaceState({}, "", "/");
});

describe("Analytics Dashboard", () => {
  it("renders the dashboard, KPI widgets, and charts", () => {
    render(<App />);

    expect(screen.getByTestId("analytics-dashboard")).toBeInTheDocument();
    expect(screen.getByTestId("dashboard-grid")).toBeInTheDocument();
    expect(screen.getByText("Revenue")).toBeInTheDocument();
    expect(screen.getByTestId("revenue-chart")).toBeInTheDocument();
    expect(screen.getByTestId("traffic-chart")).toBeInTheDocument();
  });

  it("updates URL-shareable state when filters change", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("start-date"), {
      target: { value: "2025-02-01" },
    });

    expect(window.location.search).toContain("filters=");
    expect(decodeURIComponent(window.location.search)).toContain("2025-02-01");
    expect(localStorage.getItem("analytics-dashboard")).toContain("2025-02-01");
  });

  it("restores filters and widgets from URL parameters", () => {
    const filters = {
      startDate: "2025-02-01",
      endDate: "2025-03-31",
      categories: ["SaaS"],
      regions: ["Europe"],
    };

    window.history.replaceState(
      {},
      "",
      `/?filters=${encodeURIComponent(JSON.stringify(filters))}&widgets=${encodeURIComponent(
        JSON.stringify(["revenue", "revenue-chart"]),
      )}`,
    );

    render(<App />);

    expect(screen.getByTestId("start-date")).toHaveValue("2025-02-01");
    expect(screen.getByTestId("end-date")).toHaveValue("2025-03-31");
    expect(screen.getByText("Revenue")).toBeInTheDocument();
    expect(screen.getByTestId("revenue-chart")).toBeInTheDocument();
    expect(screen.queryByTestId("traffic-chart")).not.toBeInTheDocument();
  });

  it("filters data using the selected date range", () => {
    render(<App />);

    const revenueBefore = screen.getByRole("button", {
      name: "Open Revenue details",
    }).textContent;

    fireEvent.change(screen.getByTestId("start-date"), {
      target: { value: "2025-04-01" },
    });
    fireEvent.change(screen.getByTestId("end-date"), {
      target: { value: "2025-04-30" },
    });

    const revenueAfter = screen.getByRole("button", {
      name: "Open Revenue details",
    }).textContent;

    expect(revenueAfter).not.toBe(revenueBefore);
  });

  it("shows an empty state when filters return no matching data", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("start-date"), {
      target: { value: "2024-01-01" },
    });
    fireEvent.change(screen.getByTestId("end-date"), {
      target: { value: "2024-01-31" },
    });

    expect(
      screen
        .getAllByTestId("missing-data")
        .some((element) => /no data matches/i.test(element.textContent)),
    ).toBe(true);
  });

  it("opens and closes a KPI drilldown", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(
      screen.getByRole("button", { name: "Open Revenue details" }),
    );

    expect(screen.getByTestId("drilldown-panel")).toBeInTheDocument();
    expect(
      screen.getByText("Current value:", { exact: false }),
    ).toBeInTheDocument();

    await user.click(screen.getByTestId("close-drilldown"));

    expect(screen.queryByTestId("drilldown-panel")).not.toBeInTheDocument();
  });

  it("opens a chart drilldown when a data point is selected", async () => {
    const user = userEvent.setup();
    render(<App />);

    const point = screen.getByRole("button", {
      name: /^Revenue trend data point 1:/i,
    });

    await user.click(point);

    expect(screen.getByTestId("drilldown-panel")).toBeInTheDocument();
    expect(screen.getByText("Revenue data point")).toBeInTheDocument();
  });

  it("adds and removes configurable widgets", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(
      screen.getByRole("button", { name: "Remove Revenue Trend" }),
    );

    expect(screen.queryByTestId("revenue-chart")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Widget options" }));

    const library = screen.getByTestId("widget-library");

    await user.click(
      within(library).getByRole("button", {
        name: /Revenue Trend\s+Add/i,
      }),
    );

    expect(screen.getByTestId("revenue-chart")).toBeInTheDocument();
  });

  it("reorders dashboard widgets", async () => {
    const user = userEvent.setup();
    render(<App />);

    const grid = screen.getByTestId("dashboard-grid");
    const initialFirstWidget = grid.firstElementChild;

    await user.click(screen.getByRole("button", { name: "Move Orders up" }));

    expect(grid.firstElementChild).not.toBe(initialFirstWidget);
    expect(grid.firstElementChild).toHaveTextContent("Orders");
  });

  it("resets filters to their default values", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.clear(screen.getByTestId("start-date"));
    await user.type(screen.getByTestId("start-date"), "2025-03-01");

    await user.click(screen.getByTestId("reset-filters"));

    expect(screen.getByTestId("start-date")).toHaveValue("2025-01-01");
    expect(screen.getByTestId("end-date")).toHaveValue("2025-04-30");
  });

  it("shows an error for an invalid date range", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("start-date"), {
      target: { value: "2025-04-20" },
    });
    fireEvent.change(screen.getByTestId("end-date"), {
      target: { value: "2025-01-01" },
    });

    expect(screen.getByRole("alert")).toHaveTextContent(
      /start date must be before or equal to end date/i,
    );
  });

  it("shows a live update indicator", async () => {
    vi.useFakeTimers();
    render(<App />);

    expect(screen.getByTestId("live-status")).toHaveTextContent("Live · 0");

    await vi.advanceTimersByTimeAsync(5000);

    expect(screen.getByTestId("live-status")).toHaveTextContent("Live · 1");

    vi.useRealTimers();
  });

  it("exports the current layout as JSON", async () => {
    const user = userEvent.setup();
    const createObjectURL = vi.fn(() => "blob:test-layout");
    const revokeObjectURL = vi.fn();

    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: createObjectURL,
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      value: revokeObjectURL,
    });

    render(<App />);

    await user.click(screen.getByTestId("export-layout"));

    expect(createObjectURL).toHaveBeenCalledOnce();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:test-layout");
    expect(screen.getByTestId("layout-status")).toHaveTextContent(
      /exported successfully/i,
    );
  });

  it("imports a valid dashboard layout", async () => {
    const user = userEvent.setup();
    render(<App />);

    const layout = {
      version: 1,
      widgets: ["revenue", "traffic-chart"],
      filters: {
        startDate: "2025-02-01",
        endDate: "2025-03-31",
        categories: ["SaaS"],
        regions: ["Europe"],
      },
    };

    const file = new File([JSON.stringify(layout)], "dashboard-layout.json", {
      type: "application/json",
    });

    await user.upload(screen.getByTestId("layout-file-input"), file);

    await waitFor(() => {
      expect(screen.getByTestId("layout-status")).toHaveTextContent(
        /imported successfully/i,
      );
    });

    expect(screen.getByTestId("start-date")).toHaveValue("2025-02-01");
    expect(screen.getByTestId("traffic-chart")).toBeInTheDocument();
    expect(screen.queryByTestId("revenue-chart")).not.toBeInTheDocument();
  });

  it("rejects an invalid imported layout without replacing the current layout", async () => {
    const user = userEvent.setup();
    render(<App />);

    const invalidLayout = {
      version: 99,
      widgets: ["revenue"],
      filters: {
        startDate: "2025-01-01",
        endDate: "2025-04-30",
        categories: [],
        regions: [],
      },
    };

    const file = new File(
      [JSON.stringify(invalidLayout)],
      "invalid-layout.json",
      { type: "application/json" },
    );

    await user.upload(screen.getByTestId("layout-file-input"), file);

    await waitFor(() => {
      expect(screen.getByTestId("layout-status")).toHaveTextContent(
        /unsupported layout format/i,
      );
    });

    expect(screen.getByTestId("revenue-chart")).toBeInTheDocument();
    expect(screen.getByTestId("traffic-chart")).toBeInTheDocument();
  });
});
