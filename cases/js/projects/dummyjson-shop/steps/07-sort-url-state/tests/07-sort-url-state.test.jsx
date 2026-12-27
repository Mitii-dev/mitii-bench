import { describe, expect, it } from "vitest";
import { act, screen, waitFor, within } from "@testing-library/react";
import { productById } from "./support/dummyjson.js";
import { currentHash, hashQuery, renderApp, setupShopTest } from "./support/app.js";

const api = setupShopTest();
const cards = () => screen.queryAllByTestId("product-card");
const titles = () => cards().map((c) => within(c).getByTestId("product-title").textContent.trim());
const last = (path) => api.lastRequest("GET", path);

async function grid(count = 12) {
  await waitFor(() => expect(cards()).toHaveLength(count));
}

async function categoryReady() {
  const select = await screen.findByTestId("category-select");
  await waitFor(() => expect(select.querySelector('option[value="groceries"]')).not.toBeNull());
  return select;
}

async function back() {
  await act(async () => {
    window.history.back();
  });
}

describe("step 07: sorting and URL state", () => {
  it.each([
    ["price-asc", "price", "asc"],
    ["price-desc", "price", "desc"],
    ["rating-desc", "rating", "desc"],
    ["discount-desc", "discountPercentage", "desc"],
    ["title-asc", "title", "asc"],
  ])("sort %s requests sortBy=%s&order=%s and goes into the URL", async (value, sortBy, order) => {
    const { user } = await renderApp({ path: "/products" });
    await grid();
    await user.selectOptions(screen.getByTestId("sort-select"), value);

    await waitFor(() => expect(last("/products").query.sortBy).toBe(sortBy));
    expect(last("/products").query.order).toBe(order);
    expect(hashQuery().get("sort")).toBe(value);
  });

  it("shows the API's sorted order", async () => {
    const { user } = await renderApp({ path: "/products" });
    await grid();
    await user.selectOptions(screen.getByTestId("sort-select"), "price-asc");
    await waitFor(() => expect(titles()[0]).toBe(productById(26).title));
  });

  it("relevance removes the sort", async () => {
    const { user } = await renderApp({ path: "/products?sort=price-desc" });
    await grid();
    expect(screen.getByTestId("sort-select")).toHaveValue("price-desc");
    await user.selectOptions(screen.getByTestId("sort-select"), "relevance");
    await waitFor(() => expect(last("/products").query.sortBy).toBeUndefined());
    expect(hashQuery().get("sort")).toBeNull();
  });

  it("restores category, sort and page from the URL", async () => {
    await renderApp({ path: "/products?category=groceries&sort=price-desc&page=2" });
    await grid(3);
    const req = last("/products/category/groceries");
    expect(req.query).toMatchObject({ sortBy: "price", order: "desc", skip: "12", limit: "12" });
    expect(screen.getByTestId("page-indicator")).toHaveTextContent("Page 2 of 2");
    expect(await categoryReady()).toHaveValue("groceries");
    expect(screen.getByTestId("sort-select")).toHaveValue("price-desc");
  });

  it("restores a search from the URL and sorts it", async () => {
    await renderApp({ path: "/products?q=e&sort=title-asc" });
    await waitFor(() => expect(last("/products/search")?.query).toMatchObject({ q: "e", sortBy: "title", order: "asc" }));
    expect(screen.getByTestId("search-input")).toHaveValue("e");
  });

  it("writes search, category and page changes to the URL", async () => {
    const { user } = await renderApp({ path: "/products" });
    await grid();

    await user.click(screen.getByTestId("page-next"));
    await waitFor(() => expect(hashQuery().get("page")).toBe("2"));

    await user.selectOptions(await categoryReady(), "groceries");
    await waitFor(() => expect(hashQuery().get("category")).toBe("groceries"));
    expect(["1", null]).toContain(hashQuery().get("page"));

    await user.type(screen.getByTestId("search-input"), "apple");
    await user.click(screen.getByTestId("search-submit"));
    await waitFor(() => expect(hashQuery().get("q")).toBe("apple"));
    expect(hashQuery().get("category")).toBeNull();
  });

  it("changing the sort goes back to page 1", async () => {
    const { user } = await renderApp({ path: "/products?page=3" });
    await grid(6);
    await user.selectOptions(screen.getByTestId("sort-select"), "rating-desc");
    await waitFor(() => expect(screen.getByTestId("page-indicator")).toHaveTextContent("Page 1 of 3"));
    expect(Number(last("/products").query.skip ?? 0)).toBe(0);
  });

  it("browser back and forward move through list states", async () => {
    const { user } = await renderApp({ path: "/products" });
    await grid();
    await user.selectOptions(await categoryReady(), "groceries");
    await waitFor(() => expect(screen.getByTestId("page-indicator")).toHaveTextContent("Page 1 of 2"));
    await user.click(screen.getByTestId("page-next"));
    await grid(3);

    await back();
    await waitFor(() => expect(screen.getByTestId("page-indicator")).toHaveTextContent("Page 1 of 2"));
    await grid(12);
    expect(hashQuery().get("category")).toBe("groceries");

    await back();
    await waitFor(() => expect(screen.getByTestId("page-indicator")).toHaveTextContent("Page 1 of 3"));
    await waitFor(() => expect(screen.getByTestId("category-select")).toHaveValue(""));

    await act(async () => {
      window.history.forward();
    });
    await waitFor(() => expect(screen.getByTestId("category-select")).toHaveValue("groceries"));
  });

  it("keeps the filtered list when coming back from a product", async () => {
    const { user } = await renderApp({ path: "/products?category=groceries&sort=title-asc&page=2" });
    await grid(3);
    const firstTitle = titles()[0];
    await user.click(within(cards()[0]).getByTestId("product-link"));
    await screen.findByTestId("product-detail-title");

    await back();
    await grid(3);
    expect(titles()[0]).toBe(firstTitle);
    expect(currentHash()).toContain("category=groceries");
    expect(screen.getByTestId("page-indicator")).toHaveTextContent("Page 2 of 2");
  });
});
