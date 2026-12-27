import { describe, expect, it } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import { buildCart, fixtures, productById, STARTING_CART_ID } from "./support/dummyjson.js";
import { CART_KEY, loginViaForm, readJson, renderApp, setupShopTest, waitForUser } from "./support/app.js";

const api = setupShopTest();
const money = (n) => `$${n.toFixed(2)}`;
const lines = () => screen.queryAllByTestId("cart-line");
const text = (el) => el.textContent.trim();

async function expectCount(value) {
  await waitFor(() => expect(text(screen.getByTestId("cart-count"))).toBe(String(value)));
}

describe("step 04: cart", () => {
  it("loads the user's cart through the axios client", async () => {
    await renderApp({ path: "/cart", session: true });
    await waitFor(() => expect(lines()).toHaveLength(3));

    const cart = api.lastResponse("GET", "/carts/user/:userId").data.carts[0];
    expect(api.lastRequest("GET", "/carts/user/:userId").path).toBe(`/carts/user/${fixtures.me.id}`);
    expect(api.lastRequest("GET", "/carts/user/:userId").authorization).toBe(`Bearer ${fixtures.login.accessToken}`);
    expect(api.fetchCalls("/carts/user/:userId")).toHaveLength(0);

    const titles = lines().map((l) => text(within(l).getByTestId("cart-line-title")));
    expect(titles).toEqual(cart.products.map((p) => p.title));
    const qty = lines().map((l) => text(within(l).getByTestId("cart-line-qty")));
    expect(qty).toEqual(["2", "1", "3"]);
    expect(screen.getByTestId("cart-total")).toHaveTextContent(money(cart.discountedTotal));
    await expectCount(6);
  });

  it("mirrors the loaded cart to localStorage", async () => {
    await renderApp({ path: "/cart", session: true });
    await waitFor(() => expect(lines()).toHaveLength(3));
    const stored = readJson(CART_KEY);
    expect(stored).toMatchObject({ id: STARTING_CART_ID, userId: 1, totalQuantity: 6 });
    expect(stored.products.map((p) => p.id)).toEqual([1, 6, 16]);
  });

  it("shows the cart count in the header on other pages", async () => {
    await renderApp({ path: "/products", session: true });
    await waitForUser();
    await expectCount(6);
  });

  it("loads the cart right after logging in", async () => {
    const { user } = await renderApp({ path: "/login" });
    expect(api.requestsTo("GET", "/carts/user/:userId")).toHaveLength(0);
    await loginViaForm(user);
    await expectCount(6);
    expect(api.requestsTo("GET", "/carts/user/:userId").length).toBeGreaterThan(0);
  });

  it("shows a loading state while the cart loads", async () => {
    const release = api.hold("GET", "/carts/user/:userId");
    await renderApp({ path: "/cart", session: true });
    expect(await screen.findByTestId("cart-loading")).toBeInTheDocument();
    release();
    await waitFor(() => expect(lines()).toHaveLength(3));
    expect(screen.queryByTestId("cart-loading")).not.toBeInTheDocument();
  });

  it("shows an empty state when the user has no cart", async () => {
    api.setCart(1, null);
    await renderApp({ path: "/cart", session: true });
    expect(await screen.findByTestId("cart-empty")).toBeInTheDocument();
    expect(lines()).toHaveLength(0);
    await expectCount(0);
  });

  it("shows an error with a working retry", async () => {
    api.fail("GET", "/carts/user/:userId", 500, { message: "Carts are down" });
    const { user } = await renderApp({ path: "/cart", session: true });
    expect(await screen.findByTestId("cart-error")).toBeInTheDocument();
    await user.click(screen.getByTestId("cart-retry"));
    await waitFor(() => expect(lines()).toHaveLength(3));
    expect(screen.queryByTestId("cart-error")).not.toBeInTheDocument();
  });

  it("uses the stored cart instead of refetching (DummyJSON doesn't save writes)", async () => {
    const stored = buildCart({ id: STARTING_CART_ID, userId: 1, lines: [{ id: 2, quantity: 5 }] });
    localStorage.setItem(CART_KEY, JSON.stringify(stored));
    await renderApp({ path: "/cart", session: true });

    await waitFor(() => expect(lines()).toHaveLength(1));
    expect(text(within(lines()[0]).getByTestId("cart-line-title"))).toBe(productById(2).title);
    expect(text(within(lines()[0]).getByTestId("cart-line-qty"))).toBe("5");
    expect(screen.getByTestId("cart-total")).toHaveTextContent(money(stored.discountedTotal));
    await expectCount(5);
    expect(api.requestsTo("GET", "/carts/user/:userId")).toHaveLength(0);
  });

  it("ignores a stored cart that belongs to another user", async () => {
    const other = buildCart({ id: 99, userId: 2, lines: [{ id: 2, quantity: 5 }] });
    localStorage.setItem(CART_KEY, JSON.stringify(other));
    await renderApp({ path: "/cart", session: true });

    await waitFor(() => expect(lines()).toHaveLength(3));
    expect(api.requestsTo("GET", "/carts/user/:userId")).toHaveLength(1);
    expect(readJson(CART_KEY).userId).toBe(1);
  });

  it("clears the cart on logout", async () => {
    const { user } = await renderApp({ path: "/cart", session: true });
    await waitFor(() => expect(lines()).toHaveLength(3));
    await user.click(screen.getByTestId("logout-button"));
    await waitFor(() => expect(readJson(CART_KEY)).toBeNull());
    expect(screen.queryByTestId("cart-count")).not.toBeInTheDocument();
  });

  it("does not request a cart when logged out", async () => {
    await renderApp({ path: "/products" });
    await waitFor(() => expect(screen.getAllByTestId("product-card").length).toBeGreaterThan(0));
    expect(api.requestsTo("GET", "/carts/user/:userId")).toHaveLength(0);
    expect(screen.queryByTestId("cart-count")).not.toBeInTheDocument();
  });
});
