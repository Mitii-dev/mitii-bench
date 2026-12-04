import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  App,
  filterEvents,
  getCorrelatedEvents,
  securityEvents,
} from "../src/App.jsx";

afterEach(() => {
  cleanup();
});

describe("filterEvents", () => {
  it("returns all events when no filters are active", () => {
    expect(filterEvents(securityEvents)).toHaveLength(12);
  });

  it("filters events by type", () => {
    const result = filterEvents(securityEvents, { type: "Login" });

    expect(result.length).toBeGreaterThan(0);
    expect(result.every((event) => event.type === "Login")).toBe(true);
  });

  it("filters events by outcome and severity together", () => {
    const result = filterEvents(securityEvents, {
      outcome: "Failure",
      severity: "High",
    });

    expect(result.length).toBeGreaterThan(0);
    expect(
      result.every(
        (event) => event.outcome === "Failure" && event.severity === "High",
      ),
    ).toBe(true);
  });

  it("searches across user, IP, session, resource, and event identifiers", () => {
    expect(filterEvents(securityEvents, { search: "jordan.lee" })).toHaveLength(
      4,
    );

    expect(
      filterEvents(securityEvents, { search: "203.0.113.45" }),
    ).toHaveLength(4);

    expect(
      filterEvents(securityEvents, { search: "Customer Database" }),
    ).toHaveLength(1);

    expect(filterEvents(securityEvents, { search: "evt-010" })).toHaveLength(1);
  });

  it("returns an empty array when no event matches", () => {
    expect(
      filterEvents(securityEvents, { search: "unknown-user-xyz" }),
    ).toEqual([]);
  });

  it("matches search text without case sensitivity or surrounding whitespace", () => {
    expect(
      filterEvents(securityEvents, { search: "  JORDAN.LEE  " }),
    ).toHaveLength(4);
  });
});

describe("getCorrelatedEvents", () => {
  it("returns every event belonging to the selected session", () => {
    const result = getCorrelatedEvents(securityEvents, "sess-1002");

    expect(result).toHaveLength(4);
    expect(result.every((event) => event.sessionId === "sess-1002")).toBe(true);
  });

  it("returns events in chronological order", () => {
    const result = getCorrelatedEvents(securityEvents, "sess-1001");

    const timestamps = result.map((event) =>
      new Date(event.timestamp).getTime(),
    );

    expect(timestamps).toEqual([...timestamps].sort((a, b) => a - b));
  });

  it("returns an empty array when the session ID is missing or unknown", () => {
    expect(getCorrelatedEvents(securityEvents, null)).toEqual([]);
    expect(getCorrelatedEvents(securityEvents, "unknown-session")).toEqual([]);
  });

  it("does not mutate the original events array", () => {
    const originalIds = securityEvents.map((event) => event.id);

    getCorrelatedEvents(securityEvents, "sess-1003");

    expect(securityEvents.map((event) => event.id)).toEqual(originalIds);
  });
});

describe("Security Event Investigation Console", () => {
  it("renders the event explorer and investigation sections", () => {
    render(<App />);

    expect(
      screen.getByTestId("security-investigation-console"),
    ).toBeInTheDocument();
    expect(screen.getByTestId("event-list")).toBeInTheDocument();
    expect(screen.getByTestId("session-details")).toBeInTheDocument();
    expect(screen.getByTestId("incident-timeline")).toBeInTheDocument();
    expect(screen.getByTestId("event-count")).toHaveTextContent(
      "12 of 12 events",
    );
  });

  it("filters events using the search field", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByTestId("event-search"), "jordan.lee");

    expect(screen.getByTestId("event-count")).toHaveTextContent(
      "4 of 12 events",
    );
    expect(screen.getByTestId("event-row-evt-005")).toBeInTheDocument();
    expect(screen.queryByTestId("event-row-evt-001")).not.toBeInTheDocument();
  });

  it("applies multiple filters together", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(screen.getByTestId("event-type-filter"), "Login");
    await user.selectOptions(
      screen.getByTestId("event-outcome-filter"),
      "Failure",
    );

    const eventList = screen.getByTestId("event-list");

    expect(
      within(eventList).getByTestId("event-row-evt-005"),
    ).toBeInTheDocument();
    expect(
      within(eventList).getByTestId("event-row-evt-006"),
    ).toBeInTheDocument();
    expect(
      within(eventList).queryByTestId("event-row-evt-001"),
    ).not.toBeInTheDocument();
  });

  it("shows an empty state when no events match", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByTestId("event-search"), "no-such-event");

    expect(screen.getByTestId("event-count")).toHaveTextContent(
      "0 of 12 events",
    );
    expect(screen.getByTestId("event-empty-state")).toBeInTheDocument();
  });

  it("clears filters without changing the selected session", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("event-row-evt-005"));

    expect(screen.getByTestId("correlated-event-count")).toHaveTextContent("4");

    await user.type(screen.getByTestId("event-search"), "no-such-event");
    await user.click(screen.getByTestId("clear-filters"));

    expect(screen.getByTestId("event-count")).toHaveTextContent(
      "12 of 12 events",
    );
    expect(screen.getByTestId("correlated-event-count")).toHaveTextContent("4");
  });

  it("shows session details and correlated events after selecting an event", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("event-row-evt-005"));

    expect(screen.getByTestId("session-details")).toHaveTextContent(
      "sess-1002",
    );
    expect(screen.getByTestId("session-details")).toHaveTextContent(
      "jordan.lee",
    );
    expect(screen.getByTestId("correlated-event-count")).toHaveTextContent("4");
  });

  it("builds a chronological timeline for the selected session", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("event-row-evt-010"));

    const timeline = screen.getByTestId("incident-timeline");

    expect(timeline).toHaveTextContent("evt-009");
    expect(timeline).toHaveTextContent("evt-010");
    expect(timeline).toHaveTextContent("evt-011");
    expect(timeline).toHaveTextContent("Privileged resource access was denied");

    const timelineText = timeline.textContent;

    expect(timelineText.indexOf("evt-009")).toBeLessThan(
      timelineText.indexOf("evt-010"),
    );
    expect(timelineText.indexOf("evt-010")).toBeLessThan(
      timelineText.indexOf("evt-011"),
    );
  });

  it("keeps session correlation independent of event filters", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("event-row-evt-005"));
    await user.selectOptions(
      screen.getByTestId("event-outcome-filter"),
      "Success",
    );

    expect(screen.getByTestId("event-count")).toHaveTextContent(
      "8 of 12 events",
    );
    expect(screen.getByTestId("correlated-event-count")).toHaveTextContent("4");
    expect(screen.getByTestId("incident-timeline")).toHaveTextContent(
      "evt-006",
    );
  });

  it("resets filters, selection, and timeline", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByTestId("event-search"), "jordan");
    await user.click(screen.getByTestId("event-row-evt-005"));
    await user.click(screen.getByTestId("reset-investigation"));

    expect(screen.getByTestId("event-count")).toHaveTextContent(
      "12 of 12 events",
    );
    expect(screen.getByTestId("session-details")).toHaveTextContent(
      "Select an event",
    );
    expect(screen.getByTestId("incident-timeline")).toHaveTextContent(
      "timeline will appear",
    );
    expect(screen.getByTestId("event-search")).toHaveValue("");
  });
});
