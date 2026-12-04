import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

const APP_KEY_ONE = "app-cache:users";
const APP_KEY_TWO = "app-cache:settings";
const APP_KEY_THREE = "app-cache:products";
const OTHER_KEY = "user-preferences";

function seedStorage() {
  localStorage.clear();
  localStorage.setItem(APP_KEY_ONE, JSON.stringify({ name: "Ada" }));
  localStorage.setItem(APP_KEY_TWO, JSON.stringify({ theme: "dark" }));
  localStorage.setItem(APP_KEY_THREE, "cached products");
  localStorage.setItem(OTHER_KEY, JSON.stringify({ language: "en" }));
}

describe("Browser Cache Inspection Console", () => {
  beforeEach(() => {
    seedStorage();
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it("displays only application-managed cache entries", () => {
    render(<App />);

    expect(screen.getByTestId("cache-entry-count")).toHaveTextContent("3");

    const list = screen.getByTestId("cache-entry-list");
    expect(within(list).getByText(APP_KEY_ONE)).toBeInTheDocument();
    expect(within(list).getByText(APP_KEY_TWO)).toBeInTheDocument();
    expect(within(list).getByText(APP_KEY_THREE)).toBeInTheDocument();
    expect(within(list).queryByText(OTHER_KEY)).not.toBeInTheDocument();
  });

  it("filters cache entries by key without changing stored values", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("cache-search"), {
      target: { value: "SETTINGS" },
    });

    const list = screen.getByTestId("cache-entry-list");
    expect(within(list).getByText(APP_KEY_TWO)).toBeInTheDocument();
    expect(within(list).queryByText(APP_KEY_ONE)).not.toBeInTheDocument();

    expect(localStorage.getItem(APP_KEY_TWO)).toBe(
      JSON.stringify({ theme: "dark" }),
    );
  });

  it("shows a no-match state for an unmatched search", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("cache-search"), {
      target: { value: "missing-entry" },
    });

    expect(
      screen.getByText("No cache entries match your search."),
    ).toBeInTheDocument();
  });

  it("selects and removes only explicitly selected entries", () => {
    render(<App />);

    fireEvent.click(
      screen.getByRole("checkbox", {
        name: `Select ${APP_KEY_ONE}`,
      }),
    );

    fireEvent.click(screen.getByTestId("cache-remove-selected"));

    expect(localStorage.getItem(APP_KEY_ONE)).toBeNull();
    expect(localStorage.getItem(APP_KEY_TWO)).not.toBeNull();
    expect(localStorage.getItem(OTHER_KEY)).not.toBeNull();
    expect(screen.getByTestId("cache-entry-count")).toHaveTextContent("2");
  });

  it("selects only currently visible entries with select-all", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("cache-search"), {
      target: { value: "users" },
    });

    fireEvent.click(screen.getByTestId("cache-select-all"));

    expect(
      screen.getByRole("checkbox", { name: `Select ${APP_KEY_ONE}` }),
    ).toBeChecked();

    fireEvent.change(screen.getByTestId("cache-search"), {
      target: { value: "" },
    });

    expect(
      screen.getByRole("checkbox", { name: `Select ${APP_KEY_TWO}` }),
    ).not.toBeChecked();
    expect(
      screen.getByRole("checkbox", { name: `Select ${APP_KEY_THREE}` }),
    ).not.toBeChecked();
  });

  it("disables removal when no entries are selected", () => {
    render(<App />);

    expect(screen.getByTestId("cache-remove-selected")).toBeDisabled();
  });

  it("handles non-JSON cache values without crashing", () => {
    render(<App />);

    expect(screen.getByText("cached products")).toBeInTheDocument();
  });

  it("shows an empty state when no application cache entries exist", () => {
    localStorage.clear();
    localStorage.setItem(OTHER_KEY, "keep me");

    render(<App />);

    expect(
      screen.getByText("No application cache entries found."),
    ).toBeInTheDocument();
    expect(screen.getByTestId("cache-entry-count")).toHaveTextContent("0");
    expect(localStorage.getItem(OTHER_KEY)).toBe("keep me");
  });
});
