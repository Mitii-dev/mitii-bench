import { afterEach, describe, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

afterEach(() => {
  cleanup();
});

function setInput(testId, value) {
  fireEvent.change(screen.getByTestId(testId), {
    target: { value },
  });
}

async function preview(user) {
  await user.click(screen.getByTestId("preview-schedule"));
}

describe("cron timezone preview", () => {
  it("renders the cron configuration", () => {
    render(<App />);

    expect(screen.getByTestId("cron-preview")).toBeInTheDocument();
    expect(screen.getByTestId("cron-expression")).toHaveValue("0 2 * * *");
    expect(screen.getByTestId("cron-timezone")).toHaveValue("America/New_York");
    expect(screen.getByTestId("cron-start-date")).toHaveValue("2026-03-07");
  });

  it("previews upcoming executions in the selected timezone", async () => {
    const user = userEvent.setup();
    render(<App />);

    setInput("cron-expression", "0 9 * * *");
    setInput("cron-timezone", "Asia/Kolkata");
    setInput("cron-start-date", "2026-03-07");

    await preview(user);

    const rows = screen.getAllByTestId("execution-row");
    expect(rows.length).toBe(10);

    expect(screen.getAllByTestId("execution-local-time")[0]).toHaveTextContent(
      "07/03/2026, 09:00",
    );
    expect(screen.getAllByTestId("execution-zone-label")[0]).toHaveTextContent(
      "GMT+5:30",
    );
    expect(screen.getAllByTestId("execution-utc-time")[0]).toHaveTextContent(
      "2026-03-07T03:30:00.000Z",
    );
  });

  it("supports cron lists, ranges, and steps", async () => {
    const user = userEvent.setup();
    render(<App />);

    setInput("cron-expression", "*/15 9-10 1,15 * *");
    setInput("cron-timezone", "UTC");
    setInput("cron-start-date", "2026-01-01");

    await preview(user);

    const rows = screen.getAllByTestId("execution-row");
    expect(rows.length).toBe(10);

    expect(screen.getAllByTestId("execution-local-time")[0]).toHaveTextContent(
      "01/01/2026, 09:00",
    );
    expect(screen.getAllByTestId("execution-local-time")[1]).toHaveTextContent(
      "01/01/2026, 09:15",
    );
  });

  it("rejects cron expressions with the wrong number of fields", async () => {
    const user = userEvent.setup();
    render(<App />);

    setInput("cron-expression", "0 9 * *");
    await preview(user);

    expect(screen.getByTestId("cron-error")).toHaveTextContent(
      "five-field cron expression",
    );
    expect(screen.queryByTestId("execution-list")).not.toBeInTheDocument();
  });

  it("rejects out-of-range cron values", async () => {
    const user = userEvent.setup();
    render(<App />);

    setInput("cron-expression", "90 9 * * *");
    await preview(user);

    expect(screen.getByTestId("cron-error")).toHaveTextContent(
      "Invalid value or range",
    );
  });

  it("rejects invalid timezone identifiers", async () => {
    const user = userEvent.setup();
    render(<App />);

    setInput("cron-timezone", "Invalid/Timezone");
    await preview(user);

    expect(screen.getByTestId("cron-error")).toBeInTheDocument();
    expect(screen.queryByTestId("execution-list")).not.toBeInTheDocument();
  });

  it("rejects invalid starting dates", async () => {
    const user = userEvent.setup();
    render(<App />);

    setInput("cron-start-date", "2026-02-30");
    await preview(user);

    expect(screen.getByTestId("cron-error")).toHaveTextContent(
      "valid starting date",
    );
  });

  it("skips nonexistent local times during spring-forward", async () => {
    const user = userEvent.setup();
    render(<App />);

    setInput("cron-expression", "30 2 * * *");
    setInput("cron-timezone", "America/New_York");
    setInput("cron-start-date", "2026-03-08");

    await preview(user);

    const skippedRows = screen.getAllByTestId("skipped-row");

    expect(skippedRows.length).toBeGreaterThan(0);
    expect(
      within(skippedRows[0]).getByText("2026-03-08 02:30"),
    ).toBeInTheDocument();
    expect(
      within(skippedRows[0]).getByText(/does not exist/i),
    ).toBeInTheDocument();

    const executionTimes = screen
      .getAllByTestId("execution-local-time")
      .map((element) => element.textContent);

    expect(executionTimes).not.toContain("08/03/2026, 02:30");
    expect(executionTimes[0]).toContain("09/03/2026, 02:30");
  });

  it("includes both instants for repeated local times during fall-back", async () => {
    const user = userEvent.setup();
    render(<App />);

    setInput("cron-expression", "30 1 * * *");
    setInput("cron-timezone", "America/New_York");
    setInput("cron-start-date", "2026-11-01");

    await preview(user);

    const rows = screen.getAllByTestId("execution-row");

    const repeatedRows = rows.filter((row) =>
      within(row)
        .getByTestId("execution-local-time")
        .textContent.includes("01/11/2026, 01:30"),
    );

    expect(repeatedRows).toHaveLength(2);

    const utcValues = repeatedRows.map(
      (row) => within(row).getByTestId("execution-utc-time").textContent,
    );

    expect(utcValues[0]).not.toBe(utcValues[1]);

    const zoneLabels = repeatedRows.map(
      (row) => within(row).getByTestId("execution-zone-label").textContent,
    );

    expect(zoneLabels[0]).not.toBe(zoneLabels[1]);
  });

  it("reports calendar dates that do not exist", async () => {
    const user = userEvent.setup();
    render(<App />);

    setInput("cron-expression", "0 9 31 * *");
    setInput("cron-timezone", "UTC");
    setInput("cron-start-date", "2026-02-01");

    await preview(user);

    const skippedRows = screen.getAllByTestId("calendar-skipped-row");

    expect(
      skippedRows.some((row) => row.textContent.includes("2026-02-31")),
    ).toBe(true);
    expect(
      skippedRows.some((row) => row.textContent.includes("2026-04-31")),
    ).toBe(true);
  });

  it("shows an empty state when no occurrence exists in the preview window", async () => {
    const user = userEvent.setup();
    render(<App />);

    setInput("cron-expression", "0 9 31 2 *");
    setInput("cron-timezone", "UTC");
    setInput("cron-start-date", "2026-02-01");

    await preview(user);

    expect(screen.getByTestId("preview-empty")).toBeInTheDocument();
    expect(screen.getByTestId("execution-list")).toBeEmptyDOMElement();
  });

  it("replaces previous preview results after configuration changes", async () => {
    const user = userEvent.setup();
    render(<App />);

    await preview(user);
    expect(screen.getAllByTestId("execution-row")[0]).toBeInTheDocument();

    setInput("cron-expression", "invalid");
    await preview(user);

    expect(screen.getByTestId("cron-error")).toBeInTheDocument();
    expect(screen.queryByTestId("execution-list")).not.toBeInTheDocument();
  });
});
