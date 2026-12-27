import { describe, expect, it } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import { productById, STARTING_CART_ID } from "./support/dummyjson.js";
import {
  currentHash,
  loginViaForm,
  readJson,
  renderApp,
  SECOND_SESSION,
  setupShopTest,
  waitForUser,
} from "./support/app.js";

const api = setupShopTest();
const GUEST_KEY = "shop:wishlist:guest";
const userKey = (id) => `shop:wishlist:${id}`;
const text = (el) => el.textContent.trim();
const cards = () => screen.queryAllByTestId("product-card");
const items = () => screen.queryAllByTestId("wishlist-item");
const ids = (key) => (readJson(key) ?? []).map((p) => Number(p.id));
const snapshot = (id) => {
  const p = productById(id);
  return { id: p.id, title: p.title, price: p.price, thumbnail: p.thumbnail };
};
const seedWishlist = (key, productIds) => localStorage.setItem(key, JSON.stringify(productIds.map(snapshot)));

async function grid() {
  await waitFor(() => expect(cards()).toHaveLength(12));
}

async function expectWishCount(value) {
  await waitFor(() => expect(text(screen.getByTestId("wishlist-count"))).toBe(String(value)));
}

const toggleOn = (card) => within(card).getByTestId("wishlist-toggle");

describe("step 08: wishlist", () => {
  it("guests can save and unsave a product from the grid", async () => {
    const { user } = await renderApp({ path: "/products" });
    await grid();
    await expectWishCount(0);

    await user.click(toggleOn(cards()[0]));
    await expectWishCount(1);
    expect(toggleOn(cards()[0])).toHaveAttribute("aria-pressed", "true");
    expect(readJson(GUEST_KEY)).toEqual([expect.objectContaining({ id: 1, title: productById(1).title, price: productById(1).price })]);

    await user.click(toggleOn(cards()[0]));
    await expectWishCount(0);
    expect(toggleOn(cards()[0])).toHaveAttribute("aria-pressed", "false");
    expect(ids(GUEST_KEY)).toEqual([]);
  });

  it("the detail page toggle shares the same list", async () => {
    const { user } = await renderApp({ path: "/products/3" });
    const detail = await screen.findByTestId("product-detail");
    await user.click(within(detail).getByTestId("wishlist-toggle"));
    await expectWishCount(1);

    await user.click(screen.getByTestId("nav-products"));
    await grid();
    expect(toggleOn(cards()[2])).toHaveAttribute("aria-pressed", "true");
    expect(toggleOn(cards()[0])).toHaveAttribute("aria-pressed", "false");
  });

  it("stores a logged-in user's list under their id and keeps it after a reload", async () => {
    const { user } = await renderApp({ path: "/products", session: true });
    await waitForUser();
    await grid();
    await user.click(toggleOn(cards()[1]));
    await user.click(toggleOn(cards()[4]));
    await expectWishCount(2);
    expect(ids(userKey(1))).toEqual([2, 5]);
    expect(ids(GUEST_KEY)).toEqual([]);

    cleanup();
    await renderApp({ path: "/products", session: true });
    await waitForUser();
    await grid();
    await expectWishCount(2);
    expect(toggleOn(cards()[1])).toHaveAttribute("aria-pressed", "true");
  });

  it("each user only sees their own list", async () => {
    seedWishlist(userKey(1), [1, 2]);
    await renderApp({ path: "/products", session: SECOND_SESSION });
    await waitForUser("Avery");
    await grid();
    await expectWishCount(0);
    expect(toggleOn(cards()[0])).toHaveAttribute("aria-pressed", "false");
  });

  it("the wishlist page lists saved products and can remove them", async () => {
    seedWishlist(GUEST_KEY, [4, 9]);
    const { user } = await renderApp({ path: "/wishlist" });
    await screen.findByTestId("wishlist-page");
    await waitFor(() => expect(items()).toHaveLength(2));
    expect(items().map((i) => text(within(i).getByTestId("wishlist-item-title")))).toEqual([
      productById(4).title,
      productById(9).title,
    ]);
    expect(text(within(items()[0]).getByTestId("wishlist-item-price"))).toBe(`$${productById(4).price.toFixed(2)}`);

    await user.click(within(items()[0]).getByTestId("wishlist-remove"));
    await waitFor(() => expect(items()).toHaveLength(1));
    expect(ids(GUEST_KEY)).toEqual([9]);
    await expectWishCount(1);
  });

  it("shows an empty state and the header count links to the page", async () => {
    const { user } = await renderApp({ path: "/products" });
    await grid();
    await user.click(screen.getByTestId("wishlist-count"));
    await screen.findByTestId("wishlist-page");
    expect(currentHash()).toBe("#/wishlist");
    expect(screen.getByTestId("wishlist-empty")).toBeInTheDocument();
  });

  it("move to cart adds the product and removes it from the wishlist", async () => {
    seedWishlist(userKey(1), [2, 3]);
    const { user } = await renderApp({ path: "/wishlist", session: true });
    await waitFor(() => expect(items()).toHaveLength(2));
    await waitFor(() => expect(text(screen.getByTestId("cart-count"))).toBe("6"));

    await user.click(within(items()[0]).getByTestId("wishlist-move-to-cart"));
    await waitFor(() => expect(text(screen.getByTestId("cart-count"))).toBe("7"));
    const req = api.lastRequest("PUT", "/carts/:id");
    expect(req.path).toBe(`/carts/${STARTING_CART_ID}`);
    expect(req.body.products.map((p) => Number(p.id))).toContain(2);
    await waitFor(() => expect(items()).toHaveLength(1));
    expect(ids(userKey(1))).toEqual([3]);
  });

  it("keeps the item when moving to cart fails", async () => {
    seedWishlist(userKey(1), [2]);
    api.fail("PUT", "/carts/:id", 500, { message: "Cart service down" });
    const { user } = await renderApp({ path: "/wishlist", session: true });
    await waitFor(() => expect(items()).toHaveLength(1));
    await waitFor(() => expect(text(screen.getByTestId("cart-count"))).toBe("6"));

    await user.click(within(items()[0]).getByTestId("wishlist-move-to-cart"));
    expect(await screen.findByTestId("cart-action-error")).toHaveTextContent("Cart service down");
    expect(items()).toHaveLength(1);
    expect(ids(userKey(1))).toEqual([2]);
  });

  it("guests are sent to login by move to cart and keep the item", async () => {
    seedWishlist(GUEST_KEY, [2]);
    const { user } = await renderApp({ path: "/wishlist" });
    await waitFor(() => expect(items()).toHaveLength(1));
    await user.click(within(items()[0]).getByTestId("wishlist-move-to-cart"));
    await screen.findByTestId("login-page");
    expect(ids(GUEST_KEY)).toEqual([2]);
    expect(api.requestsTo("PUT", "/carts/:id")).toHaveLength(0);
  });

  it("merges the guest list into the user's list on login", async () => {
    seedWishlist(GUEST_KEY, [2, 3]);
    seedWishlist(userKey(1), [3, 4]);
    const { user } = await renderApp({ path: "/login" });
    await loginViaForm(user);
    await waitForUser();

    await expectWishCount(3);
    expect(ids(userKey(1)).sort((a, b) => a - b)).toEqual([2, 3, 4]);
    expect(ids(GUEST_KEY)).toEqual([]);

    await user.click(screen.getByTestId("logout-button"));
    await expectWishCount(0);
    expect(ids(userKey(1))).toHaveLength(3);
  });

  it("saving and removing never call the API", async () => {
    const { user } = await renderApp({ path: "/products" });
    await grid();
    const before = api.requests.length;
    await user.click(toggleOn(cards()[0]));
    await expectWishCount(1);
    await user.click(toggleOn(cards()[0]));
    await expectWishCount(0);
    expect(api.requests.slice(before)).toEqual([]);
  });
});
