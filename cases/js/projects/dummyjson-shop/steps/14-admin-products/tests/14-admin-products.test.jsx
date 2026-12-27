import { describe, expect, it } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import { productById, SECOND_USER } from "./support/dummyjson.js";
import { loginViaForm, readJson, renderApp, SECOND_SESSION, setupShopTest, waitForUser } from "./support/app.js";

const api = setupShopTest();
const CATALOG_KEY = "shop:catalog";
const text = (el) => el.textContent.trim();
const rows = () => screen.queryAllByTestId("admin-product-row");
const rowTitles = () => rows().map((r) => text(within(r).getByTestId("admin-product-title")));
const rowFor = (title) => rows().find((r) => text(within(r).getByTestId("admin-product-title")) === title);
const cards = () => screen.queryAllByTestId("product-card");
const cardTitles = () => cards().map((c) => text(within(c).getByTestId("product-title")));
const catalog = () => readJson(CATALOG_KEY) ?? {};
const NEW_PRODUCT = { title: "Bench Lamp", price: "24.5", stock: "7", category: "groceries", description: "A lamp for benchmarks." };

async function openAdmin() {
  const view = await renderApp({ path: "/admin/products", session: true });
  await screen.findByTestId("admin-page");
  await waitFor(() => expect(rows()).toHaveLength(30));
  return view;
}

async function fillForm(user, values) {
  for (const [field, value] of Object.entries(values)) {
    const input = screen.getByTestId(`admin-${field}`);
    if (input.tagName === "SELECT") {
      await waitFor(() => expect(input.querySelector(`option[value="${value}"]`)).not.toBeNull());
      await user.selectOptions(input, value);
    } else {
      await user.clear(input);
      if (value !== "") await user.type(input, value);
    }
  }
}

async function createProduct(user, values = NEW_PRODUCT) {
  await fillForm(user, values);
  await user.click(screen.getByTestId("admin-save"));
  await waitFor(() => expect(rowFor(values.title)).toBeDefined());
}

async function showProducts(user) {
  await user.click(screen.getByTestId("nav-products"));
  await screen.findByTestId("products-page");
  await waitFor(() => expect(cards().length).toBeGreaterThan(0));
}

describe("step 14: admin products", () => {
  it("is only for logged-in users", async () => {
    await renderApp({ path: "/admin/products" });
    await screen.findByTestId("login-page");
  });

  it("refuses users without the admin role", async () => {
    await renderApp({ path: "/admin/products", session: SECOND_SESSION });
    await waitForUser("Avery");
    expect(await screen.findByTestId("admin-denied")).toBeInTheDocument();
    expect(screen.queryByTestId("admin-page")).toBeNull();
    expect(screen.queryByTestId("nav-admin")).toBeNull();
  });

  it("knows the role right after logging in with the form", async () => {
    const { user } = await renderApp({ path: "/login" });
    await loginViaForm(user, SECOND_USER);
    await waitForUser("Avery");
    window.location.hash = "#/admin/products";
    expect(await screen.findByTestId("admin-denied")).toBeInTheDocument();

    await user.click(screen.getByTestId("logout-button"));
    await screen.findByTestId("login-page");
    await loginViaForm(user);
    await waitForUser("Emily");
    await user.click(await screen.findByTestId("nav-admin"));
    await screen.findByTestId("admin-page");
    await waitFor(() => expect(rows()).toHaveLength(30));
  });

  it("lists every product with one request", async () => {
    await openAdmin();
    expect(api.lastRequest("GET", "/products").query.limit).toBe("0");
    expect(text(within(rows()[0]).getByTestId("admin-product-price"))).toBe("$9.99");
  });

  it("validates the form before sending anything", async () => {
    const { user } = await openAdmin();
    await fillForm(user, { title: "", price: "0", stock: "-1" });
    await user.click(screen.getByTestId("admin-save"));
    for (const field of ["title", "price", "stock"]) {
      expect(await screen.findByTestId(`admin-error-${field}`)).toBeInTheDocument();
    }
    expect(api.requestsTo("POST", "/products/add")).toHaveLength(0);
  });

  it("creates a product through the API and keeps it locally with its own id", async () => {
    const { user } = await openAdmin();
    await createProduct(user);
    const post = api.lastRequest("POST", "/products/add");
    expect(post.body).toMatchObject({ title: "Bench Lamp", price: 24.5, stock: 7, category: "groceries" });
    expect(rowTitles()[0]).toBe("Bench Lamp");

    await createProduct(user, { ...NEW_PRODUCT, title: "Bench Chair" });
    expect(catalog().created.map((p) => p.id)).toEqual(["local-1", "local-2"]);
    expect(catalog().created[0]).toMatchObject({ title: "Bench Lamp", price: 24.5, stock: 7, category: "groceries" });
  });

  it("shows created products to shoppers, without ordering them", async () => {
    const { user } = await openAdmin();
    await createProduct(user);
    await showProducts(user);
    expect(cardTitles()[0]).toBe("Bench Lamp");
    expect(within(cards()[0]).getByTestId("add-to-cart")).toBeDisabled();

    await user.selectOptions(screen.getByTestId("category-select"), "groceries");
    await waitFor(() => expect(cardTitles()[0]).toBe("Bench Lamp"));

    await user.click(within(cards()[0]).getByTestId("product-link"));
    expect(text(await screen.findByTestId("product-detail-title"))).toBe("Bench Lamp");
    expect(text(screen.getByTestId("product-detail-price"))).toBe("$24.50");
    expect(api.requestsTo("GET", "/products/local-1")).toHaveLength(0);
  });

  it("edits an API product with PUT and shoppers see the change", async () => {
    const { user } = await openAdmin();
    await user.click(within(rowFor(productById(1).title)).getByTestId("admin-edit"));
    expect(screen.getByTestId("admin-title")).toHaveValue(productById(1).title);
    await fillForm(user, { price: "7.5" });
    await user.click(screen.getByTestId("admin-save"));

    await waitFor(() => expect(text(within(rowFor(productById(1).title)).getByTestId("admin-product-price"))).toBe("$7.50"));
    const put = api.lastRequest("PUT", "/products/:id");
    expect(put.path).toBe("/products/1");
    expect(put.body).toMatchObject({ price: 7.5 });
    expect(catalog().updated["1"]).toMatchObject({ price: 7.5 });

    await showProducts(user);
    expect(text(within(cards()[0]).getByTestId("product-price"))).toBe("$7.50");
    await user.click(within(cards()[0]).getByTestId("product-link"));
    await waitFor(() => expect(text(screen.getByTestId("product-detail-price"))).toBe("$7.50"));
  });

  it("deletes an API product with DELETE and hides it from shoppers", async () => {
    const { user } = await openAdmin();
    const title = productById(2).title;
    await user.click(within(rowFor(title)).getByTestId("admin-delete"));
    await waitFor(() => expect(rowFor(title)).toBeUndefined());
    expect(api.lastRequest("DELETE", "/products/:id").path).toBe("/products/2");
    expect(catalog().deleted.map(Number)).toEqual([2]);

    await showProducts(user);
    expect(cardTitles()).not.toContain(title);
    window.location.hash = "#/products/2";
    expect(await screen.findByTestId("product-not-found")).toBeInTheDocument();
  });

  it("edits and deletes local products without calling the API", async () => {
    const { user } = await openAdmin();
    await createProduct(user);
    const before = api.requests.length;

    await user.click(within(rowFor("Bench Lamp")).getByTestId("admin-edit"));
    await fillForm(user, { title: "Bench Lamp XL" });
    await user.click(screen.getByTestId("admin-save"));
    await waitFor(() => expect(rowFor("Bench Lamp XL")).toBeDefined());
    expect(catalog().created[0]).toMatchObject({ id: "local-1", title: "Bench Lamp XL" });

    await user.click(within(rowFor("Bench Lamp XL")).getByTestId("admin-delete"));
    await waitFor(() => expect(rowFor("Bench Lamp XL")).toBeUndefined());
    expect(catalog().created ?? []).toEqual([]);
    expect(api.requests.slice(before)).toEqual([]);
  });

  it("keeps the catalog unchanged when the API refuses", async () => {
    api.fail("DELETE", "/products/:id", 500, { message: "Delete failed upstream" });
    const { user } = await openAdmin();
    const title = productById(3).title;
    await user.click(within(rowFor(title)).getByTestId("admin-delete"));
    expect(await screen.findByTestId("admin-error")).toHaveTextContent("Delete failed upstream");
    expect(rowFor(title)).toBeDefined();
    expect(catalog().deleted ?? []).toEqual([]);
  });

  it("keeps admin changes after a reload", async () => {
    const { user } = await openAdmin();
    await user.click(within(rowFor(productById(4).title)).getByTestId("admin-delete"));
    await waitFor(() => expect(rows()).toHaveLength(29));
    await createProduct(user);

    cleanup();
    await renderApp({ path: "/admin/products", session: true });
    await screen.findByTestId("admin-page");
    await waitFor(() => expect(rows()).toHaveLength(30));
    expect(rowTitles()[0]).toBe("Bench Lamp");
    expect(rowFor(productById(4).title)).toBeUndefined();
  });
});
