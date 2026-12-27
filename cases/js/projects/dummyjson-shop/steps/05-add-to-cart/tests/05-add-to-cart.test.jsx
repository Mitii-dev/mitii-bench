import { describe, expect, it } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { API, buildCart, productById, STARTING_CART_ID } from "./support/dummyjson.js";
import { CART_KEY, currentHash, readJson, renderApp, setupShopTest } from "./support/app.js";

const api = setupShopTest();
const money = (n) => `$${n.toFixed(2)}`;
const text = (el) => el.textContent.trim();
const cards = () => screen.queryAllByTestId("product-card");
const lines = () => screen.queryAllByTestId("cart-line");
const byId = (list) => [...list].sort((a, b) => a.id - b.id);
const sentLines = (req) => byId(req.body.products.map((p) => ({ id: Number(p.id), quantity: Number(p.quantity) })));

async function expectCount(value) {
  await waitFor(() => expect(text(screen.getByTestId("cart-count"))).toBe(String(value)));
}

function lineFor(productId) {
  const title = productById(productId).title;
  return lines().find((l) => text(within(l).getByTestId("cart-line-title")) === title);
}

async function openGrid(options = {}) {
  const view = await renderApp({ path: "/products", session: true, ...options });
  await waitFor(() => expect(cards()).toHaveLength(12));
  await expectCount(options.expectedCount ?? 6);
  return view;
}

async function openCart() {
  const view = await renderApp({ path: "/cart", session: true });
  await waitFor(() => expect(lines()).toHaveLength(3));
  return view;
}

describe("step 05: add to cart", () => {
  it("adds a new product from the grid with a full-list PUT", async () => {
    const { user } = await openGrid();
    await user.click(within(cards()[1]).getByTestId("add-to-cart"));

    await expectCount(7);
    const req = api.lastRequest("PUT", "/carts/:id");
    expect(req.path).toBe(`/carts/${STARTING_CART_ID}`);
    expect(req.body.merge).not.toBe(true);
    expect(sentLines(req)).toEqual([
      { id: 1, quantity: 2 },
      { id: 2, quantity: 1 },
      { id: 6, quantity: 1 },
      { id: 16, quantity: 3 },
    ]);
    expect(readJson(CART_KEY).totalQuantity).toBe(7);
    expect(api.fetchCalls("/carts/:id")).toHaveLength(0);
  });

  it("increments a product that is already in the cart", async () => {
    const { user } = await openGrid();
    await user.click(within(cards()[0]).getByTestId("add-to-cart"));
    await expectCount(7);
    expect(sentLines(api.lastRequest("PUT", "/carts/:id"))).toEqual([
      { id: 1, quantity: 3 },
      { id: 6, quantity: 1 },
      { id: 16, quantity: 3 },
    ]);
  });

  it("adds from the product detail page", async () => {
    const { user } = await renderApp({ path: "/products/6", session: true });
    await screen.findByTestId("product-detail-title");
    await expectCount(6);
    await user.click(within(screen.getByTestId("product-detail")).getByTestId("add-to-cart"));
    await expectCount(7);
    expect(sentLines(api.lastRequest("PUT", "/carts/:id"))).toContainEqual({ id: 6, quantity: 2 });
  });

  it("creates a cart with POST /carts/add when the user has none, then updates it", async () => {
    api.setCart(1, null);
    const { user } = await openGrid({ expectedCount: 0 });

    await user.click(within(cards()[1]).getByTestId("add-to-cart"));
    await expectCount(1);
    const created = api.lastRequest("POST", "/carts/add");
    expect(created.body.userId).toBe(1);
    expect(sentLines(created)).toEqual([{ id: 2, quantity: 1 }]);
    expect(api.requestsTo("PUT", "/carts/:id")).toHaveLength(0);

    await user.click(within(cards()[2]).getByTestId("add-to-cart"));
    await expectCount(2);
    const updated = api.lastRequest("PUT", "/carts/:id");
    expect(updated.path).toBe(`/carts/${api.lastResponse("POST", "/carts/add").data.id}`);
    expect(sentLines(updated)).toEqual([
      { id: 2, quantity: 1 },
      { id: 3, quantity: 1 },
    ]);
  });

  it("shows totals and count from the API response, not computed locally", async () => {
    api.server.use(
      http.put(`${API}/carts/:id`, () =>
        HttpResponse.json({
          ...buildCart({ id: STARTING_CART_ID, userId: 1, lines: [{ id: 1, quantity: 3 }] }),
          totalQuantity: 42,
          discountedTotal: 4242.42,
        }),
      ),
    );
    const { user } = await openCart();
    await user.click(within(lineFor(1)).getByTestId("qty-increase"));

    await expectCount(42);
    await waitFor(() => expect(screen.getByTestId("cart-total")).toHaveTextContent(money(4242.42)));
    expect(lines()).toHaveLength(1);
    expect(readJson(CART_KEY).discountedTotal).toBe(4242.42);
  });

  it("increases and decreases quantities on the cart page", async () => {
    const { user } = await openCart();

    await user.click(within(lineFor(1)).getByTestId("qty-increase"));
    await waitFor(() => expect(text(within(lineFor(1)).getByTestId("cart-line-qty"))).toBe("3"));
    expect(sentLines(api.lastRequest("PUT", "/carts/:id"))).toContainEqual({ id: 1, quantity: 3 });
    expect(screen.getByTestId("cart-total")).toHaveTextContent(
      money(api.lastResponse("PUT", "/carts/:id").data.discountedTotal),
    );
    await expectCount(7);

    await user.click(within(lineFor(16)).getByTestId("qty-decrease"));
    await waitFor(() => expect(text(within(lineFor(16)).getByTestId("cart-line-qty"))).toBe("2"));
    expect(sentLines(api.lastRequest("PUT", "/carts/:id"))).toEqual([
      { id: 1, quantity: 3 },
      { id: 6, quantity: 1 },
      { id: 16, quantity: 2 },
    ]);
    await expectCount(6);
  });

  it("does not decrease below 1", async () => {
    await openCart();
    expect(within(lineFor(6)).getByTestId("qty-decrease")).toBeDisabled();
  });

  it("removes a line and keeps it removed", async () => {
    const { user } = await openCart();
    await user.click(within(lineFor(6)).getByTestId("remove-line"));

    await waitFor(() => expect(lines()).toHaveLength(2));
    expect(lineFor(6)).toBeUndefined();
    expect(sentLines(api.lastRequest("PUT", "/carts/:id"))).toEqual([
      { id: 1, quantity: 2 },
      { id: 16, quantity: 3 },
    ]);
    expect(screen.getByTestId("cart-total")).toHaveTextContent(
      money(api.lastResponse("PUT", "/carts/:id").data.discountedTotal),
    );
    await expectCount(5);
    expect(readJson(CART_KEY).products.map((p) => p.id)).toEqual([1, 16]);
  });

  it("shows the empty state after removing every line", async () => {
    const { user } = await openCart();
    for (const id of [1, 6, 16]) {
      await user.click(within(lineFor(id)).getByTestId("remove-line"));
      await waitFor(() => expect(lineFor(id)).toBeUndefined());
    }
    expect(await screen.findByTestId("cart-empty")).toBeInTheDocument();
    await expectCount(0);
  });

  it("rolls back and shows an error when adding fails", async () => {
    api.fail("PUT", "/carts/:id", 500, { message: "Cart update failed" });
    const { user } = await openGrid();
    await user.click(within(cards()[1]).getByTestId("add-to-cart"));

    await waitFor(() => expect(screen.getByTestId("cart-action-error")).toHaveTextContent("Cart update failed"));
    await expectCount(6);
    expect(readJson(CART_KEY).totalQuantity).toBe(6);
  });

  it("rolls back a failed change on the cart page", async () => {
    api.fail("PUT", "/carts/:id", 500, { message: "Cart update failed" });
    const { user } = await openCart();
    await user.click(within(lineFor(6)).getByTestId("remove-line"));

    expect(await screen.findByTestId("cart-action-error")).toBeInTheDocument();
    await waitFor(() => expect(lines()).toHaveLength(3));
    expect(text(within(lineFor(1)).getByTestId("cart-line-qty"))).toBe("2");
    await expectCount(6);
    expect(readJson(CART_KEY).products.map((p) => p.id)).toEqual([1, 6, 16]);
  });

  it("keeps changes after a reload", async () => {
    const { user, unmount } = await openGrid();
    await user.click(within(cards()[1]).getByTestId("add-to-cart"));
    await expectCount(7);
    unmount();

    const before = api.requestsTo("GET", "/carts/user/:userId").length;
    await renderApp({ path: "/cart", session: true });
    await waitFor(() => expect(lines()).toHaveLength(4));
    await expectCount(7);
    expect(api.requestsTo("GET", "/carts/user/:userId")).toHaveLength(before);
  });

  it("sends logged-out shoppers to the login page", async () => {
    const { user } = await renderApp({ path: "/products" });
    await waitFor(() => expect(cards()).toHaveLength(12));
    await user.click(within(cards()[0]).getByTestId("add-to-cart"));

    await waitFor(() => expect(currentHash()).toBe("#/login"));
    expect(api.requestsTo("PUT", "/carts/:id")).toHaveLength(0);
    expect(api.requestsTo("POST", "/carts/add")).toHaveLength(0);
  });
});
