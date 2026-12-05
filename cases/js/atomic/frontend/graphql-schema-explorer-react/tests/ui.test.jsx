import React from "react";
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

afterEach(cleanup);

describe("GraphQL Schema Explorer", () => {
  it("renders the schema explorer and initial Query type", () => {
    render(<App />);

    expect(screen.getByTestId("schema-explorer")).toBeTruthy();
    expect(screen.getByTestId("schema-search")).toBeTruthy();
    expect(screen.getByTestId("type-list")).toBeTruthy();
    expect(screen.getByTestId("type-details")).toBeTruthy();
    expect(
      within(screen.getByTestId("type-details")).getByRole("heading", {
        name: "Query",
      }),
    ).toBeTruthy();
  });

  it("displays fields and arguments for the selected type", async () => {
    const user = userEvent.setup();
    render(<App />);

    const userType = screen
      .getAllByTestId("type-item")
      .find((item) => item.textContent.includes("User"));

    await user.click(userType);

    expect(screen.getByTestId("field-list")).toBeTruthy();
    expect(screen.getByText("createdAt")).toBeTruthy();
    expect(screen.getByText("posts")).toBeTruthy();
    expect(screen.getByText("limit")).toBeTruthy();
  });

  it("shows required and optional argument information", () => {
    render(<App />);

    expect(screen.getAllByText("Required").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Optional").length).toBeGreaterThan(0);
  });

  it("filters types by type name", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("schema-search"), {
      target: { value: "comment" },
    });

    const matchingTypes = screen.getAllByTestId("type-item");

    expect(matchingTypes).toHaveLength(2);
    expect(matchingTypes.map((item) => item.textContent)).toEqual(
      expect.arrayContaining(["PostOBJECT", "CommentOBJECT"]),
    );
  });

  it("finds a parent type when a field name matches", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("schema-search"), {
      target: { value: "comments" },
    });

    const results = screen.getAllByTestId("type-item");
    expect(results.some((item) => item.textContent.includes("Post"))).toBe(
      true,
    );
  });

  it("search is case-insensitive", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("schema-search"), {
      target: { value: "POST" },
    });

    expect(
      screen
        .getAllByTestId("type-item")
        .some((item) => item.textContent.includes("Post")),
    ).toBe(true);
  });

  it("shows an empty state when there are no matching results", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("schema-search"), {
      target: { value: "no-such-schema-entry" },
    });

    expect(screen.getByTestId("search-empty-state")).toBeTruthy();
    expect(screen.queryAllByTestId("type-item")).toHaveLength(0);
  });

  it("restores all types when the search is cleared", () => {
    render(<App />);

    const search = screen.getByTestId("schema-search");

    fireEvent.change(search, {
      target: { value: "comment" },
    });
    expect(screen.getAllByTestId("type-item")).toHaveLength(2);

    fireEvent.change(search, {
      target: { value: "" },
    });

    expect(screen.getAllByTestId("type-item")).toHaveLength(8);
  });

  it("navigates from Query to User through a type reference", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Open type User" }));

    expect(
      within(screen.getByTestId("type-details")).getByRole("heading", {
        name: "User",
      }),
    ).toBeTruthy();
  });

  it("navigates between related types and supports back navigation", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Open type User" }));

    await user.click(screen.getByRole("button", { name: "Open type Post" }));

    expect(
      within(screen.getByTestId("type-details")).getByRole("heading", {
        name: "Post",
      }),
    ).toBeTruthy();

    await user.click(screen.getByTestId("navigation-back"));

    expect(
      within(screen.getByTestId("type-details")).getByRole("heading", {
        name: "User",
      }),
    ).toBeTruthy();
  });

  it("does not make scalar references navigable", () => {
    render(<App />);

    expect(screen.queryByRole("button", { name: "Open type ID" })).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Open type String" }),
    ).toBeNull();
  });

  it("displays scalar type details without an object field list", async () => {
    const user = userEvent.setup();
    render(<App />);

    const scalar = screen
      .getAllByTestId("type-item")
      .find((item) => item.textContent.includes("String"));

    await user.click(scalar);

    expect(
      within(screen.getByTestId("type-details")).getByRole("heading", {
        name: "String",
      }),
    ).toBeTruthy();

    expect(
      screen.getByText(
        "Scalar types do not contain fields or object relationships.",
      ),
    ).toBeTruthy();
  });
});
