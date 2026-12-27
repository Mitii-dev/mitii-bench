import { describe, expect, it } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import { fixtures, productById } from "./support/dummyjson.js";
import { currentHash, renderApp, setupShopTest } from "./support/app.js";

const api = setupShopTest();
const money = (n) => `$${n.toFixed(2)}`;

const cards = () => screen.queryAllByTestId("product-card");
const cardTitles = () => cards().map((c) => within(c).getByTestId("product-title").textContent.trim());

async function waitForCards(count) {
  await waitFor(() => expect(cards()).toHaveLength(count));
}

async function waitForCategoryOptions() {
  const select = await screen.findByTestId("category-select");
  await waitFor(() => expect(select.querySelector('option[value="groceries"]')).not.toBeNull());
  return select;
}

describe("step 03: products", () => {
  it("loads the first 12 products through the axios client", async () => {
    await renderApp({ path: "/products" });
    await waitForCards(12);

    const req = api.lastRequest("GET", "/products");
    expect(req.query.limit).toBe("12");
    expect(Number(req.query.skip ?? 0)).toBe(0);
    expect(api.fetchCalls("/products")).toHaveLength(0);

    const first = within(cards()[0]);
    expect(first.getByTestId("product-title")).toHaveTextContent(fixtures.products[0].title);
    expect(first.getByTestId("product-price")).toHaveTextContent(money(fixtures.products[0].price));
    expect(screen.getByTestId("product-grid")).toBeInTheDocument();
    expect(screen.getByTestId("page-indicator")).toHaveTextContent("Page 1 of 3");
    expect(screen.getByTestId("page-prev")).toBeDisabled();
    expect(screen.getByTestId("page-next")).toBeEnabled();
  });

  it("shows a loading state until products arrive", async () => {
    const release = api.hold("GET", "/products");
    await renderApp({ path: "/products" });
    expect(await screen.findByTestId("products-loading")).toBeInTheDocument();
    expect(cards()).toHaveLength(0);

    release();
    await waitForCards(12);
    expect(screen.queryByTestId("products-loading")).not.toBeInTheDocument();
  });

  it("paginates with skip and disables next on the last page", async () => {
    const { user } = await renderApp({ path: "/products" });
    await waitForCards(12);

    await user.click(screen.getByTestId("page-next"));
    await waitFor(() => expect(screen.getByTestId("page-indicator")).toHaveTextContent("Page 2 of 3"));
    expect(api.lastRequest("GET", "/products").query.skip).toBe("12");
    await waitFor(() => expect(cardTitles()[0]).toBe(productById(13).title));

    await user.click(screen.getByTestId("page-next"));
    await waitFor(() => expect(screen.getByTestId("page-indicator")).toHaveTextContent("Page 3 of 3"));
    await waitForCards(6);
    expect(api.lastRequest("GET", "/products").query.skip).toBe("24");
    expect(screen.getByTestId("page-next")).toBeDisabled();

    await user.click(screen.getByTestId("page-prev"));
    await waitFor(() => expect(screen.getByTestId("page-indicator")).toHaveTextContent("Page 2 of 3"));
    expect(api.lastRequest("GET", "/products").query.skip).toBe("12");
  });

  it("searches only on submit", async () => {
    const { user } = await renderApp({ path: "/products" });
    await waitForCards(12);

    await user.type(screen.getByTestId("search-input"), "mascara");
    expect(api.requestsTo("GET", "/products/search")).toHaveLength(0);

    await user.click(screen.getByTestId("search-submit"));
    await waitFor(() => expect(api.requestsTo("GET", "/products/search")).toHaveLength(1));
    const req = api.lastRequest("GET", "/products/search");
    expect(req.query.q).toBe("mascara");
    expect(req.query.limit).toBe("12");
    await waitFor(() => expect(cardTitles()).toContain("Essence Mascara Lash Princess"));
    expect(screen.getByTestId("page-indicator")).toHaveTextContent("Page 1 of 1");
  });

  it("starts a new search on page 1 and an empty search shows everything again", async () => {
    const { user } = await renderApp({ path: "/products" });
    await waitForCards(12);
    await user.click(screen.getByTestId("page-next"));
    await waitFor(() => expect(screen.getByTestId("page-indicator")).toHaveTextContent("Page 2 of 3"));

    await user.type(screen.getByTestId("search-input"), "e");
    await user.click(screen.getByTestId("search-submit"));
    await waitFor(() => expect(api.lastRequest("GET", "/products/search")?.query.q).toBe("e"));
    expect(Number(api.lastRequest("GET", "/products/search").query.skip ?? 0)).toBe(0);

    await user.clear(screen.getByTestId("search-input"));
    const before = api.requestsTo("GET", "/products").length;
    await user.click(screen.getByTestId("search-submit"));
    await waitFor(() => expect(api.requestsTo("GET", "/products").length).toBeGreaterThan(before));
    await waitForCards(12);
    expect(screen.getByTestId("page-indicator")).toHaveTextContent("Page 1 of 3");
  });

  it("shows an empty state when nothing matches", async () => {
    const { user } = await renderApp({ path: "/products" });
    await waitForCards(12);
    await user.type(screen.getByTestId("search-input"), "zzzz-no-match");
    await user.click(screen.getByTestId("search-submit"));
    expect(await screen.findByTestId("products-empty")).toBeInTheDocument();
    expect(cards()).toHaveLength(0);
  });

  it("filters by category with pagination", async () => {
    const { user } = await renderApp({ path: "/products" });
    await waitForCards(12);
    const select = await waitForCategoryOptions();

    await user.selectOptions(select, "groceries");
    await waitFor(() => expect(api.requestsTo("GET", "/products/category/groceries")).toHaveLength(1));
    const req = api.lastRequest("GET", "/products/category/groceries");
    expect(req.query.limit).toBe("12");
    await waitFor(() => expect(cardTitles()[0]).toBe(productById(16).title));
    expect(screen.getByTestId("page-indicator")).toHaveTextContent("Page 1 of 2");

    await user.click(screen.getByTestId("page-next"));
    await waitForCards(3);
    expect(api.lastRequest("GET", "/products/category/groceries").query.skip).toBe("12");

    await user.selectOptions(select, "");
    await waitFor(() => expect(screen.getByTestId("page-indicator")).toHaveTextContent("Page 1 of 3"));
    await waitFor(() => expect(cardTitles()[0]).toBe(fixtures.products[0].title));
  });

  it("searching clears the category filter", async () => {
    const { user } = await renderApp({ path: "/products" });
    await waitForCards(12);
    const select = await waitForCategoryOptions();
    await user.selectOptions(select, "furniture");
    await waitForCards(5);

    await user.type(screen.getByTestId("search-input"), "mascara");
    await user.click(screen.getByTestId("search-submit"));
    await waitFor(() => expect(cardTitles()).toEqual(["Essence Mascara Lash Princess"]));
    expect(select).toHaveValue("");
  });

  it("shows an error with a working retry", async () => {
    api.fail("GET", "/products", 500, { message: "Products are unavailable" });
    const { user } = await renderApp({ path: "/products" });

    expect(await screen.findByTestId("products-error")).toBeInTheDocument();
    expect(cards()).toHaveLength(0);
    await user.click(screen.getByTestId("products-retry"));
    await waitForCards(12);
    expect(screen.queryByTestId("products-error")).not.toBeInTheDocument();
  });

  it("opens the detail page from a card", async () => {
    const { user } = await renderApp({ path: "/products" });
    await waitForCards(12);
    await user.click(within(cards()[0]).getByTestId("product-link"));

    await waitFor(() => expect(currentHash()).toBe("#/products/1"));
    const product = fixtures.products[0];
    expect(await screen.findByTestId("product-detail-title")).toHaveTextContent(product.title);
    expect(screen.getByTestId("product-detail-price")).toHaveTextContent(money(product.price));
    expect(screen.getByTestId("product-detail-description")).toHaveTextContent(product.description);
    expect(api.requestsTo("GET", "/products/1")).toHaveLength(1);
  });

  it("loads a detail page directly from the URL", async () => {
    const release = api.hold("GET", "/products/:id");
    await renderApp({ path: "/products/6" });
    expect(await screen.findByTestId("product-loading")).toBeInTheDocument();
    release();
    expect(await screen.findByTestId("product-detail-title")).toHaveTextContent(productById(6).title);
    expect(screen.queryByTestId("product-loading")).not.toBeInTheDocument();
  });

  it("switches detail pages when the id in the URL changes", async () => {
    await renderApp({ path: "/products/6" });
    expect(await screen.findByTestId("product-detail-title")).toHaveTextContent(productById(6).title);
    window.location.hash = "#/products/7";
    await waitFor(() => expect(screen.getByTestId("product-detail-title")).toHaveTextContent(productById(7).title));
  });

  it("shows the API message for an unknown product", async () => {
    await renderApp({ path: "/products/999" });
    expect(await screen.findByTestId("product-not-found")).toHaveTextContent("Product with id '999' not found");
    expect(screen.queryByTestId("product-detail-title")).not.toBeInTheDocument();
  });

  it("shows an error state when the detail request fails", async () => {
    api.fail("GET", "/products/:id", 500);
    await renderApp({ path: "/products/2" });
    expect(await screen.findByTestId("product-error")).toBeInTheDocument();
  });
});
