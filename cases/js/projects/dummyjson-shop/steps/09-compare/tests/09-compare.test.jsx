import { describe, expect, it } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import { productById } from "./support/dummyjson.js";
import { currentHash, readJson, renderApp, setupShopTest } from "./support/app.js";

const api = setupShopTest();
const COMPARE_KEY = "shop:compare";
const text = (el) => el.textContent.trim();
const cards = () => screen.queryAllByTestId("product-card");
const toggleOn = (card) => within(card).getByTestId("compare-toggle");
const stored = () => (readJson(COMPARE_KEY) ?? []).map(Number);
const seed = (ids) => localStorage.setItem(COMPARE_KEY, JSON.stringify(ids));
const columns = () => screen.queryAllByTestId("compare-product");
const columnTitles = () => columns().map((c) => text(within(c).getByTestId("compare-product-title")));
const rowCells = (field) => within(screen.getByTestId(`compare-row-${field}`)).getAllByRole("cell");
const rowValues = (field) => rowCells(field).map(text);

async function grid() {
  await waitFor(() => expect(cards()).toHaveLength(12));
}

async function expectCompareCount(value) {
  await waitFor(() => expect(text(screen.getByTestId("compare-count"))).toBe(String(value)));
}

async function table(count) {
  await screen.findByTestId("compare-table");
  await waitFor(() => expect(columns()).toHaveLength(count));
}

describe("step 09: compare", () => {
  it("adds and removes products from the grid", async () => {
    const { user } = await renderApp({ path: "/products" });
    await grid();
    await expectCompareCount(0);

    await user.click(toggleOn(cards()[0]));
    await user.click(toggleOn(cards()[5]));
    await expectCompareCount(2);
    expect(stored()).toEqual([1, 6]);
    expect(toggleOn(cards()[5])).toHaveAttribute("aria-pressed", "true");

    await user.click(toggleOn(cards()[0]));
    await expectCompareCount(1);
    expect(stored()).toEqual([6]);
    expect(toggleOn(cards()[0])).toHaveAttribute("aria-pressed", "false");
  });

  it("allows at most 4 products", async () => {
    const { user } = await renderApp({ path: "/products" });
    await grid();
    for (const i of [0, 1, 2, 3]) await user.click(toggleOn(cards()[i]));
    await expectCompareCount(4);

    await user.click(toggleOn(cards()[4]));
    expect(await screen.findByTestId("compare-error")).toHaveTextContent(/4/);
    expect(stored()).toEqual([1, 2, 3, 4]);
    expect(toggleOn(cards()[4])).toHaveAttribute("aria-pressed", "false");

    await user.click(toggleOn(cards()[0]));
    await user.click(toggleOn(cards()[4]));
    await waitFor(() => expect(stored()).toEqual([2, 3, 4, 5]));
    expect(screen.queryByTestId("compare-error")).toBeNull();
  });

  it("the detail page toggle uses the same list", async () => {
    seed([2]);
    const { user } = await renderApp({ path: "/products/7" });
    const detail = await screen.findByTestId("product-detail");
    await expectCompareCount(1);
    await user.click(within(detail).getByTestId("compare-toggle"));
    await expectCompareCount(2);
    expect(stored()).toEqual([2, 7]);
  });

  it("loads each product and shows a column per product in order", async () => {
    seed([6, 1, 16]);
    await renderApp({ path: "/compare" });
    await table(3);

    for (const id of [6, 1, 16]) expect(api.requestsTo("GET", `/products/${id}`).length).toBeGreaterThan(0);
    expect(columnTitles()).toEqual([productById(6).title, productById(1).title, productById(16).title]);
    expect(rowValues("price")).toEqual(["$49.99", "$9.99", "$1.99"]);
    expect(rowValues("rating")).toEqual(["4.37", "2.56", "4.19"]);
    expect(rowValues("stock")).toEqual(["29", "99", "8"]);
  });

  it("shows the real spec fields, with a dash when a field is missing", async () => {
    seed([1, 16]);
    await renderApp({ path: "/compare" });
    await table(2);
    expect(rowValues("brand")).toEqual(["Essence", "—"]);
    expect(rowValues("category")).toEqual(["beauty", "groceries"]);
    expect(rowValues("availabilityStatus")).toEqual(["In Stock", "In Stock"]);
    expect(rowValues("warrantyInformation")).toEqual(["1 week warranty", "3 year warranty"]);
    expect(rowValues("shippingInformation")).toEqual(["Ships in 3-5 business days", "Ships in 2 weeks"]);
    expect(rowValues("returnPolicy")).toEqual(["No return policy", "90 days return policy"]);
  });

  it("marks the lowest price and the highest rating", async () => {
    seed([6, 1, 16]);
    await renderApp({ path: "/compare" });
    await table(3);
    expect(rowCells("price").map((c) => c.getAttribute("data-best"))).toEqual([null, null, "true"]);
    expect(rowCells("rating").map((c) => c.getAttribute("data-best"))).toEqual(["true", null, null]);
  });

  it("removing a column updates the list; under 2 products shows the empty state", async () => {
    seed([1, 6]);
    const { user } = await renderApp({ path: "/compare" });
    await table(2);
    await user.click(within(columns()[0]).getByTestId("compare-remove"));
    await screen.findByTestId("compare-empty");
    expect(screen.queryByTestId("compare-table")).toBeNull();
    expect(stored()).toEqual([6]);
    await expectCompareCount(1);
  });

  it("keeps the list after a reload and the header links to the page", async () => {
    const { user } = await renderApp({ path: "/products" });
    await grid();
    await user.click(toggleOn(cards()[2]));
    await user.click(toggleOn(cards()[3]));
    await expectCompareCount(2);

    cleanup();
    const second = await renderApp({ path: "/products" });
    await grid();
    await expectCompareCount(2);
    await second.user.click(screen.getByTestId("compare-count"));
    await table(2);
    expect(currentHash()).toBe("#/compare");
  });

  it("drops products that no longer exist", async () => {
    seed([1, 9999, 6]);
    await renderApp({ path: "/compare" });
    await table(2);
    expect(columnTitles()).toEqual([productById(1).title, productById(6).title]);
    await waitFor(() => expect(stored()).toEqual([1, 6]));
  });

  it("clear empties the comparison", async () => {
    seed([1, 6, 16]);
    const { user } = await renderApp({ path: "/compare" });
    await table(3);
    await user.click(screen.getByTestId("compare-clear"));
    await screen.findByTestId("compare-empty");
    expect(stored()).toEqual([]);
    await expectCompareCount(0);
  });
});
