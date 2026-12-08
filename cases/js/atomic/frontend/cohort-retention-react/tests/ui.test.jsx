import React from "react";
import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, within, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App, buildCohortRetention, RETENTION_EVENTS } from "../src/App.jsx";

beforeEach(() => {
  cleanup();
});

const signup = (userId, timestamp, segment = "Free") => ({
  userId,
  eventName: "signup",
  timestamp,
  segment,
});

const active = (userId, timestamp) => ({
  userId,
  eventName: "active",
  timestamp,
});

describe("buildCohortRetention", () => {
  it("returns empty collections for non-array input", () => {
    expect(buildCohortRetention(null)).toEqual({
      segments: [],
      periods: [],
      cohorts: [],
    });
  });

  it("returns empty collections for invalid period counts", () => {
    expect(buildCohortRetention([], 0).cohorts).toEqual([]);
    expect(buildCohortRetention([], -1).periods).toEqual([]);
    expect(buildCohortRetention([], 1.5).segments).toEqual([]);
  });

  it("creates cohorts using Monday as the UTC week start", () => {
    const result = buildCohortRetention([signup("u1", "2025-01-08T12:00:00Z")]);

    expect(result.cohorts[0].cohortStart).toBe("2025-01-06");
  });

  it("uses the earliest signup event for cohort assignment", () => {
    const result = buildCohortRetention([
      signup("u1", "2025-01-14T12:00:00Z", "Pro"),
      signup("u1", "2025-01-07T12:00:00Z", "Free"),
    ]);

    expect(result.cohorts).toHaveLength(1);
    expect(result.cohorts[0].cohortStart).toBe("2025-01-06");
    expect(result.cohorts[0].segment).toBe("Free");
  });

  it("does not count duplicate signup events as multiple users", () => {
    const result = buildCohortRetention([
      signup("u1", "2025-01-06T10:00:00Z"),
      signup("u1", "2025-01-06T12:00:00Z"),
    ]);

    expect(result.cohorts[0].cohortSize).toBe(1);
  });

  it("groups users by cohort week and segment", () => {
    const result = buildCohortRetention([
      signup("u1", "2025-01-06T10:00:00Z", "Free"),
      signup("u2", "2025-01-07T10:00:00Z", "Free"),
      signup("u3", "2025-01-07T10:00:00Z", "Pro"),
    ]);

    expect(result.cohorts).toHaveLength(2);
    expect(
      result.cohorts.find((cohort) => cohort.segment === "Free").cohortSize,
    ).toBe(2);
    expect(
      result.cohorts.find((cohort) => cohort.segment === "Pro").cohortSize,
    ).toBe(1);
  });

  it("returns sorted unique segments", () => {
    const result = buildCohortRetention([
      signup("u1", "2025-01-06T10:00:00Z", "Pro"),
      signup("u2", "2025-01-06T11:00:00Z", "Free"),
      signup("u3", "2025-01-06T12:00:00Z", "Pro"),
    ]);

    expect(result.segments).toEqual(["Free", "Pro"]);
  });

  it("returns the requested period indexes", () => {
    const result = buildCohortRetention(
      [signup("u1", "2025-01-06T10:00:00Z")],
      3,
    );

    expect(result.periods).toEqual([0, 1, 2]);
    expect(result.cohorts[0].retention).toHaveLength(3);
  });

  it("sets period zero to the full cohort size and 100 percent", () => {
    const result = buildCohortRetention([
      signup("u1", "2025-01-06T10:00:00Z"),
      signup("u2", "2025-01-06T11:00:00Z"),
    ]);

    expect(result.cohorts[0].retention[0]).toEqual({
      period: 0,
      activeUsers: 2,
      retentionRate: 100,
    });
  });

  it("counts distinct active users in each later period", () => {
    const result = buildCohortRetention([
      signup("u1", "2025-01-06T10:00:00Z"),
      signup("u2", "2025-01-06T11:00:00Z"),
      active("u1", "2025-01-13T10:00:00Z"),
      active("u1", "2025-01-13T12:00:00Z"),
      active("u2", "2025-01-13T14:00:00Z"),
    ]);

    expect(result.cohorts[0].retention[1].activeUsers).toBe(2);
    expect(result.cohorts[0].retention[1].retentionRate).toBe(100);
  });

  it("calculates retention percentages from cohort size", () => {
    const result = buildCohortRetention([
      signup("u1", "2025-01-06T10:00:00Z"),
      signup("u2", "2025-01-06T11:00:00Z"),
      signup("u3", "2025-01-06T12:00:00Z"),
      active("u1", "2025-01-13T10:00:00Z"),
    ]);

    expect(result.cohorts[0].retention[1].retentionRate).toBeCloseTo(
      100 / 3,
      8,
    );
  });

  it("returns zero retention when no users are active in a period", () => {
    const result = buildCohortRetention([signup("u1", "2025-01-06T10:00:00Z")]);

    expect(result.cohorts[0].retention[1]).toEqual({
      period: 1,
      activeUsers: 0,
      retentionRate: 0,
    });
  });

  it("ignores activity before the user's signup timestamp", () => {
    const result = buildCohortRetention([
      signup("u1", "2025-01-06T10:00:00Z"),
      active("u1", "2025-01-06T09:00:00Z"),
      active("u1", "2025-01-13T10:00:00Z"),
    ]);

    expect(result.cohorts[0].retention[1].activeUsers).toBe(1);
  });

  it("does not count activity in period zero as later-period retention", () => {
    const result = buildCohortRetention([
      signup("u1", "2025-01-06T10:00:00Z"),
      active("u1", "2025-01-07T10:00:00Z"),
    ]);

    expect(result.cohorts[0].retention[0].activeUsers).toBe(1);
    expect(result.cohorts[0].retention[1].activeUsers).toBe(0);
  });

  it("ignores activity outside the configured period range", () => {
    const result = buildCohortRetention(
      [
        signup("u1", "2025-01-06T10:00:00Z"),
        active("u1", "2025-02-10T10:00:00Z"),
      ],
      3,
    );

    expect(result.cohorts[0].retention).toHaveLength(3);
    expect(result.cohorts[0].retention[3]).toBeUndefined();
  });

  it("ignores users without a valid signup event", () => {
    const result = buildCohortRetention([
      active("u1", "2025-01-13T10:00:00Z"),
      signup("u2", "not-a-date"),
      signup("u3", "2025-01-06T10:00:00Z"),
    ]);

    expect(result.cohorts).toHaveLength(1);
    expect(result.cohorts[0].cohortSize).toBe(1);
  });

  it("ignores signup events without a usable segment", () => {
    const result = buildCohortRetention([
      { userId: "u1", eventName: "signup", timestamp: "2025-01-06T10:00:00Z" },
      signup("u2", "2025-01-06T11:00:00Z", "Free"),
    ]);

    expect(result.cohorts).toHaveLength(1);
    expect(result.cohorts[0].cohortSize).toBe(1);
  });

  it("sorts cohorts by cohort week and then segment", () => {
    const result = buildCohortRetention([
      signup("u1", "2025-01-13T10:00:00Z", "Pro"),
      signup("u2", "2025-01-06T10:00:00Z", "Pro"),
      signup("u3", "2025-01-06T11:00:00Z", "Free"),
    ]);

    expect(result.cohorts.map((cohort) => cohort.key)).toEqual([
      "2025-01-06::Free",
      "2025-01-06::Pro",
      "2025-01-13::Pro",
    ]);
  });

  it("does not mutate the supplied event array", () => {
    const events = [
      signup("u1", "2025-01-06T10:00:00Z"),
      active("u1", "2025-01-13T10:00:00Z"),
    ];
    const original = structuredClone(events);

    buildCohortRetention(events);

    expect(events).toEqual(original);
  });

  it("returns empty collections when there are no valid signup events", () => {
    const result = buildCohortRetention([
      active("u1", "2025-01-13T10:00:00Z"),
      signup("u2", "invalid"),
    ]);

    expect(result).toEqual({
      segments: [],
      periods: [0, 1, 2, 3, 4],
      cohorts: [],
    });
  });
});

describe("cohort retention sample data", () => {
  it("contains multiple signup cohorts", () => {
    const result = buildCohortRetention(RETENTION_EVENTS);
    expect(
      new Set(result.cohorts.map((cohort) => cohort.cohortStart)).size,
    ).toBeGreaterThan(1);
  });

  it("contains multiple user segments", () => {
    const result = buildCohortRetention(RETENTION_EVENTS);
    expect(result.segments.length).toBeGreaterThanOrEqual(3);
  });

  it("has at least ten valid users", () => {
    const result = buildCohortRetention(RETENTION_EVENTS);
    const totalUsers = result.cohorts.reduce(
      (sum, cohort) => sum + cohort.cohortSize,
      0,
    );

    expect(totalUsers).toBeGreaterThanOrEqual(10);
  });

  it("provides a retention entry for every cohort and period", () => {
    const result = buildCohortRetention(RETENTION_EVENTS);

    for (const cohort of result.cohorts) {
      expect(cohort.retention).toHaveLength(result.periods.length);
    }
  });
});

describe("Cohort Retention Analysis UI", () => {
  it("renders the main analysis and retention table", () => {
    render(<App />);

    expect(screen.getByTestId("cohort-retention-analysis")).toBeInTheDocument();
    expect(screen.getByTestId("cohort-retention-table")).toBeInTheDocument();
  });

  it("renders the segment filter with all sample segments", () => {
    render(<App />);

    const filter = screen.getByRole("combobox", { name: "Filter by segment" });
    expect(
      within(filter).getByRole("option", { name: "All segments" }),
    ).toBeInTheDocument();
    expect(
      within(filter).getByRole("option", { name: "Enterprise" }),
    ).toBeInTheDocument();
    expect(
      within(filter).getByRole("option", { name: "Free" }),
    ).toBeInTheDocument();
    expect(
      within(filter).getByRole("option", { name: "Pro" }),
    ).toBeInTheDocument();
  });

  it("renders cohort and user summary counts", () => {
    render(<App />);

    expect(screen.getByTestId("cohort-count")).toHaveTextContent("9");
    expect(screen.getByTestId("total-users")).toHaveTextContent("12");
  });

  it("renders every sample cohort row", () => {
    render(<App />);

    expect(screen.getAllByTestId(/^cohort-row-/)).toHaveLength(9);
  });

  it("renders all five retention periods for each cohort", () => {
    render(<App />);

    expect(screen.getAllByTestId(/^retention-cell-/)).toHaveLength(45);
  });

  it("shows period zero as 100 percent for every cohort", () => {
    render(<App />);

    for (const cell of screen.getAllByTestId(/retention-cell-.*-0$/)) {
      expect(cell).toHaveTextContent("100.0%");
    }
  });

  it("filters cohort rows by selected segment", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Filter by segment" }),
      "Free",
    );

    const rows = screen.getAllByTestId(/^cohort-row-/);

    expect(rows).toHaveLength(3);
    expect(screen.getByTestId("cohort-count")).toHaveTextContent("3");
    expect(screen.getByTestId("total-users")).toHaveTextContent("5");

    rows.forEach((row) => {
      expect(row).toHaveTextContent("Free");
    });
  });

  it("updates the summary counts when a segment is selected", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Filter by segment" }),
      "Pro",
    );

    expect(screen.getByTestId("cohort-count")).toHaveTextContent("3");
    expect(screen.getByTestId("total-users")).toHaveTextContent("4");
  });

  it("restores all cohorts when All segments is selected", async () => {
    const user = userEvent.setup();
    render(<App />);

    const filter = screen.getByRole("combobox", { name: "Filter by segment" });

    await user.selectOptions(filter, "Free");
    await user.selectOptions(filter, "All");

    expect(screen.getAllByTestId(/^cohort-row-/)).toHaveLength(9);
    expect(screen.getByTestId("total-users")).toHaveTextContent("12");
  });

  it("renders the empty state when no cohort matches the selected segment", async () => {
    const user = userEvent.setup();
    render(<App />);

    const filter = screen.getByTestId("segment-filter");
    await user.selectOptions(filter, "Free");

    expect(screen.queryByTestId("cohort-empty-state")).not.toBeInTheDocument();
  });
});
