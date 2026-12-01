import { afterEach, describe, expect, it, vi } from "vitest";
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
  vi.useRealTimers();
});

describe("Search Explorer", () => {
  it("renders the search interface and federated result groups", () => {
    render(<App />);

    expect(screen.getByTestId("search-explorer")).toBeInTheDocument();
    expect(screen.getByTestId("search-input")).toBeInTheDocument();
    expect(screen.getByTestId("search-results")).toBeInTheDocument();
    expect(screen.getAllByTestId("result-group").length).toBeGreaterThan(0);
  });

  it("searches across result fields", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByTestId("search-input"), "indexing");
    await user.click(screen.getByTestId("search-button"));

    expect(screen.getByText("Search results are missing")).toBeInTheDocument();
    expect(screen.queryByText("Avery Johnson")).not.toBeInTheDocument();
  });

  it("shows autocomplete suggestions and executes a selected suggestion", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByTestId("search-input"), "Search API");

    await user.click(
      await screen.findByRole("option", { name: "Search API Reference" }),
    );

    expect(screen.getByTestId("search-input")).toHaveValue(
      "Search API Reference",
    );
  });

  it("supports keyboard navigation in autocomplete", async () => {
    const user = userEvent.setup();
    render(<App />);

    const input = screen.getByTestId("search-input");
    await user.type(input, "search");

    const firstOption = await screen.findByRole("option", {
      name: "Search API Reference",
    });

    await user.keyboard("{ArrowDown}");
    expect(firstOption).toHaveAttribute("aria-selected", "true");

    await user.keyboard("{Enter}");
    expect(input).toHaveValue("Search API Reference");
  });

  it("records executed searches and restores a history item", async () => {
    const user = userEvent.setup();
    render(<App />);

    const input = screen.getByTestId("search-input");
    await user.type(input, "onboarding");
    await user.click(screen.getByTestId("search-button"));

    expect(screen.getByTestId("search-history")).toHaveTextContent(
      "onboarding",
    );

    await user.clear(input);
    await user.click(
      within(screen.getByTestId("search-history")).getByText("onboarding"),
    );

    expect(input).toHaveValue("onboarding");
    expect(
      screen.getByText("Engineering Onboarding Guide"),
    ).toBeInTheDocument();
  });

  it("clears query history", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByTestId("search-input"), "portal");
    await user.click(screen.getByTestId("search-button"));
    await user.click(screen.getByTestId("clear-history"));

    expect(screen.getByTestId("search-history")).toHaveTextContent(
      "No recent searches",
    );
  });

  it("combines source, category, and status filters", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(screen.getByTestId("category-filter"), "Projects");
    await user.selectOptions(screen.getByTestId("status-filter"), "Planned");

    expect(screen.getByText("Developer Portal Refresh")).toBeInTheDocument();
    expect(screen.queryByText("Unified Search")).not.toBeInTheDocument();

    const sourceCheckboxes = screen.getAllByTestId("source-filter");
    await user.click(sourceCheckboxes[2]);

    expect(
      screen.queryByText("Developer Portal Refresh"),
    ).not.toBeInTheDocument();
  });

  it("clears all facets and source selections", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(screen.getByTestId("category-filter"), "People");
    await user.click(screen.getByTestId("clear-filters"));

    expect(screen.getByTestId("category-filter")).toHaveValue("All");
    expect(screen.getByTestId("status-filter")).toHaveValue("All");
    expect(
      screen.getAllByTestId("source-filter").every((item) => item.checked),
    ).toBe(true);
  });

  it("adds and applies a query rule", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("add-query-rule"));

    const fields = screen.getAllByTestId("query-rule-field");
    const operators = screen.getAllByTestId("query-rule-operator");
    const values = screen.getAllByTestId("query-rule-value");

    await user.selectOptions(fields[0], "title");
    await user.selectOptions(operators[0], "contains");
    await user.type(values[0], "Unified");

    expect(screen.getByText("Unified Search")).toBeInTheDocument();
    expect(
      screen.queryByText("Developer Portal Refresh"),
    ).not.toBeInTheDocument();
  });

  it("supports nested query groups and OR logic", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("add-query-group"));

    const groups = screen.getAllByTestId("query-group-logic");
    await user.selectOptions(groups[1], "OR");

    const addRuleButtons = screen.getAllByRole("button", {
      name: "Add rule",
    });

    await user.click(addRuleButtons[0]);

    const values = screen.getAllByTestId("query-rule-value");

    await user.type(values[0], "Unified");
    await user.type(values[1], "onboarding");

    expect(screen.getByText("Unified Search")).toBeInTheDocument();
    expect(
      screen.getByText("Engineering Onboarding Guide"),
    ).toBeInTheDocument();
  });

  it("saves, applies, and deletes a search preset", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByTestId("search-input"), "search");
    await user.click(screen.getByTestId("search-button"));

    await user.type(screen.getByTestId("preset-name"), "Search preset");
    await user.click(screen.getByTestId("save-preset"));

    expect(screen.getByTestId("preset-item")).toHaveTextContent(
      "Search preset",
    );

    await user.clear(screen.getByTestId("search-input"));
    await user.click(screen.getByText("Search preset"));

    expect(screen.getByTestId("search-input")).toHaveValue("search");

    await user.click(
      screen.getByRole("button", { name: "Delete Search preset" }),
    );

    expect(screen.queryByTestId("preset-item")).not.toBeInTheDocument();
  });

  it("shows an empty state when nothing matches", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByTestId("search-input"), "no-such-record");
    await user.click(screen.getByTestId("search-button"));

    expect(screen.getByTestId("empty-results")).toBeInTheDocument();
  });

  it("opens and closes a result detail panel", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByText("Engineering Onboarding Guide"));

    expect(screen.getByTestId("result-detail")).toBeInTheDocument();
    expect(
      screen.getByText(/engineering, onboarding, setup/i),
    ).toBeInTheDocument();

    await user.click(screen.getByTestId("close-result-detail"));
    expect(screen.queryByTestId("result-detail")).not.toBeInTheDocument();
  });

  it("keeps healthy-source results available when a source fails", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(
      screen.getByLabelText("Source to simulate failure"),
      "Documents",
    );
    await user.click(screen.getByTestId("source-failure-toggle"));

    expect(screen.getByTestId("source-failures")).toHaveTextContent(
      "Documents is unavailable",
    );
    expect(
      screen.queryByText("Engineering Onboarding Guide"),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Avery Johnson")).toBeInTheDocument();
  });

  it("retries a failed source without clearing the current query", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByTestId("search-input"), "search");
    await user.click(screen.getByTestId("search-button"));

    await user.selectOptions(
      screen.getByLabelText("Source to simulate failure"),
      "Documents",
    );
    await user.click(screen.getByTestId("source-failure-toggle"));
    await user.click(screen.getByTestId("retry-source"));

    expect(screen.queryByTestId("source-failures")).not.toBeInTheDocument();
    expect(screen.getByTestId("search-input")).toHaveValue("search");
    expect(
      within(screen.getByTestId("search-results")).getByText(
        "Search API Reference",
      ),
    ).toBeInTheDocument();
  });

  it("moves the active result with keyboard navigation and opens it with Enter", async () => {
    render(<App />);

    const resultList = screen.getByRole("list", { name: "Search results" });
    resultList.focus();

    fireEvent.keyDown(resultList, { key: "ArrowDown" });
    fireEvent.keyDown(resultList, { key: "Enter" });

    expect(screen.getByTestId("result-detail")).toBeInTheDocument();
  });
});

const SOURCES_INDEX_SUPPORT = 3;
