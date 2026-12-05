import { afterEach, describe, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

afterEach(() => {
  cleanup();
});

function submitReport(report) {
  fireEvent.change(screen.getByTestId("build-report"), {
    target: { value: JSON.stringify(report, null, 2) },
  });

  fireEvent.click(screen.getByTestId("audit-build"));
}

function createReport(
  artifacts,
  budgets = {
    totalBytes: 100000,
    gzipBytes: 30000,
  },
) {
  return { budgets, artifacts };
}

describe("Bundle Size Budget Dashboard", () => {
  it("renders the sample report and its initial budget summary", () => {
    render(<App />);

    expect(screen.getByTestId("bundle-size-dashboard")).toBeTruthy();
    expect(screen.getByTestId("artifact-count").textContent).toBe("3");
    expect(screen.getByTestId("over-budget-count").textContent).toBe("1");
    expect(screen.getAllByTestId("artifact-row")).toHaveLength(3);
    expect(screen.getAllByTestId("module-row")).toHaveLength(5);
  });

  it("marks an artifact over budget when either size exceeds its limit", () => {
    render(<App />);

    submitReport(
      createReport([
        {
          name: "raw-over.js",
          sizeBytes: 100001,
          gzipBytes: 20000,
          modules: [],
        },
        {
          name: "gzip-over.js",
          sizeBytes: 90000,
          gzipBytes: 30001,
          modules: [],
        },
        {
          name: "within.js",
          sizeBytes: 100000,
          gzipBytes: 30000,
          modules: [],
        },
      ]),
    );

    const rows = screen.getAllByTestId("artifact-row");

    expect(within(rows[0]).getByTestId("artifact-status").textContent).toBe(
      "Over budget",
    );
    expect(within(rows[1]).getByTestId("artifact-status").textContent).toBe(
      "Over budget",
    );
    expect(within(rows[2]).getByTestId("artifact-status").textContent).toBe(
      "Within budget",
    );
    expect(screen.getByTestId("over-budget-count").textContent).toBe("2");
  });

  it("ranks modules across artifacts by uncompressed size", () => {
    render(<App />);

    submitReport(
      createReport([
        {
          name: "main.js",
          sizeBytes: 100000,
          gzipBytes: 25000,
          modules: [
            { name: "small", sizeBytes: 1000 },
            { name: "largest", sizeBytes: 70000 },
          ],
        },
        {
          name: "vendor.js",
          sizeBytes: 150000,
          gzipBytes: 40000,
          modules: [
            { name: "medium", sizeBytes: 35000 },
            { name: "second-largest", sizeBytes: 50000 },
          ],
        },
      ]),
    );

    const rows = screen.getAllByTestId("module-row");

    expect(rows).toHaveLength(4);
    expect(within(rows[0]).getByTestId("module-name").textContent).toBe(
      "largest",
    );
    expect(within(rows[1]).getByTestId("module-name").textContent).toBe(
      "second-largest",
    );
    expect(within(rows[2]).getByTestId("module-name").textContent).toBe(
      "medium",
    );
  });

  it("limits the module ranking to five entries", () => {
    render(<App />);

    submitReport(
      createReport([
        {
          name: "main.js",
          sizeBytes: 100000,
          gzipBytes: 20000,
          modules: Array.from({ length: 8 }, (_, index) => ({
            name: `module-${index + 1}`,
            sizeBytes: (index + 1) * 1000,
          })),
        },
      ]),
    );

    const rows = screen.getAllByTestId("module-row");

    expect(rows).toHaveLength(5);
    expect(within(rows[0]).getByTestId("module-name").textContent).toBe(
      "module-8",
    );
  });

  it("calculates each module's percentage of its artifact size", () => {
    render(<App />);

    submitReport(
      createReport([
        {
          name: "main.js",
          sizeBytes: 100000,
          gzipBytes: 20000,
          modules: [{ name: "half", sizeBytes: 50000 }],
        },
      ]),
    );

    expect(screen.getByTestId("module-share").textContent).toBe("50.0%");
  });

  it("shows an empty state when artifacts have no modules", () => {
    render(<App />);

    submitReport(
      createReport([
        {
          name: "empty.js",
          sizeBytes: 1000,
          gzipBytes: 300,
          modules: [],
        },
      ]),
    );

    expect(screen.getByTestId("no-modules").textContent).toContain(
      "No module data",
    );
    expect(screen.queryAllByTestId("module-row")).toHaveLength(0);
  });

  it("uses deterministic ordering for modules with equal sizes", () => {
    render(<App />);

    submitReport(
      createReport([
        {
          name: "z.js",
          sizeBytes: 10000,
          gzipBytes: 3000,
          modules: [{ name: "shared", sizeBytes: 5000 }],
        },
        {
          name: "a.js",
          sizeBytes: 10000,
          gzipBytes: 3000,
          modules: [{ name: "shared", sizeBytes: 5000 }],
        },
      ]),
    );

    const rows = screen.getAllByTestId("module-row");

    expect(rows).toHaveLength(2);
    expect(within(rows[0]).getByTestId("module-artifact").textContent).toBe(
      "a.js",
    );
    expect(within(rows[1]).getByTestId("module-artifact").textContent).toBe(
      "z.js",
    );
  });

  it("rejects malformed JSON and preserves the previous audit", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("build-report"), {
      target: { value: "{invalid json" },
    });
    fireEvent.click(screen.getByTestId("audit-build"));

    expect(screen.getByTestId("audit-error").textContent).toContain("JSON");
    expect(screen.getByTestId("artifact-count").textContent).toBe("3");
  });

  it("rejects invalid budgets and malformed artifact entries", () => {
    render(<App />);

    submitReport(
      createReport(
        [{ name: "main.js", sizeBytes: 1000, gzipBytes: 300, modules: [] }],
        { totalBytes: 0, gzipBytes: 300 },
      ),
    );

    expect(screen.getByTestId("audit-error").textContent).toContain(
      "positive finite numbers",
    );

    submitReport(
      createReport([
        {
          name: "main.js",
          sizeBytes: 1000,
          gzipBytes: 300,
          modules: [{ name: "invalid-module", sizeBytes: -1 }],
        },
      ]),
    );

    expect(screen.getByTestId("audit-error").textContent).toContain(
      "valid sizeBytes",
    );
    expect(screen.getByTestId("artifact-count").textContent).toBe("3");
  });

  it("rejects duplicate artifact names", () => {
    render(<App />);

    submitReport(
      createReport([
        {
          name: "main.js",
          sizeBytes: 1000,
          gzipBytes: 300,
          modules: [],
        },
        {
          name: "main.js",
          sizeBytes: 2000,
          gzipBytes: 600,
          modules: [],
        },
      ]),
    );

    expect(screen.getByTestId("audit-error").textContent).toContain(
      "Duplicate artifact name",
    );
  });
});
