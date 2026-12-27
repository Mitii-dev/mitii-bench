import { describe, expect, it } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import { buildCart, STARTING_CART_ID } from "./support/dummyjson.js";
import { currentHash, readJson, renderApp, SECOND_SESSION, setupShopTest, waitForUser } from "./support/app.js";

const api = setupShopTest();
const ORDERS_KEY = "shop:orders:1";
const STATUSES = ["placed", "confirmed", "shipped", "out-for-delivery", "delivered"];
const text = (el) => el.textContent.trim();
const rows = () => screen.queryAllByTestId("order-row");
const stored = () => readJson(ORDERS_KEY) ?? [];

function makeOrder({ id, status = "placed", createdAt, lines = [{ id: 1, quantity: 1 }], total = 1471 }) {
  const items = buildCart({ id: 1, userId: 1, lines }).products.map(
    ({ id: productId, title, price, quantity, discountedTotal, thumbnail }) => ({
      id: productId,
      title,
      price,
      quantity,
      discountedTotal,
      thumbnail,
    }),
  );
  return {
    id,
    userId: 1,
    createdAt,
    status,
    items,
    address: { name: "Emily Johnson", line1: "1 Main St", city: "Phoenix", state: "AZ", zip: "85001", phone: "6025550100" },
    delivery: "standard",
    coupon: null,
    pricing: { subtotal: 999, productDiscount: 99, couponDiscount: 0, shipping: 499, tax: 72, total, coupon: null, couponError: null },
  };
}

const ORDER_A = makeOrder({ id: "ORD-A", createdAt: "2026-03-01T10:00:00.000Z", total: 1471 });
const ORDER_B = makeOrder({
  id: "ORD-B",
  status: "shipped",
  createdAt: "2026-04-02T10:00:00.000Z",
  lines: [
    { id: 1, quantity: 1 },
    { id: 2, quantity: 2 },
  ],
  total: 5432,
});

const seed = (orders, key = ORDERS_KEY) => localStorage.setItem(key, JSON.stringify(orders));

async function openDetail(order) {
  seed([order]);
  const view = await renderApp({ path: `/orders/${order.id}`, session: true });
  await screen.findByTestId("order-detail");
  return view;
}

const status = () => screen.getByTestId("order-status").getAttribute("data-status");
const timelineStates = () =>
  screen.getAllByTestId("timeline-step").map((s) => [s.getAttribute("data-status"), s.getAttribute("data-state")]);

describe("step 12: orders", () => {
  it("is only for logged-in users", async () => {
    await renderApp({ path: "/orders" });
    await screen.findByTestId("login-page");
  });

  it("shows an empty state", async () => {
    await renderApp({ path: "/orders", session: true });
    expect(await screen.findByTestId("orders-empty")).toBeInTheDocument();
  });

  it("lists orders newest first with status and total", async () => {
    seed([ORDER_A, ORDER_B]);
    await renderApp({ path: "/orders", session: true });
    await waitFor(() => expect(rows()).toHaveLength(2));
    expect(rows().map((r) => text(within(r).getByTestId("order-row-id")))).toEqual(["ORD-B", "ORD-A"]);
    expect(within(rows()[0]).getByTestId("order-row-status")).toHaveAttribute("data-status", "shipped");
    expect(text(within(rows()[0]).getByTestId("order-row-total"))).toBe("$54.32");
    expect(text(within(rows()[1]).getByTestId("order-row-total"))).toBe("$14.71");
  });

  it("opens an order with its items, address and timeline", async () => {
    seed([ORDER_A, ORDER_B]);
    const { user } = await renderApp({ path: "/orders", session: true });
    await waitFor(() => expect(rows()).toHaveLength(2));
    await user.click(within(rows()[0]).getByTestId("order-row-link"));

    const detail = await screen.findByTestId("order-detail");
    expect(currentHash()).toBe("#/orders/ORD-B");
    expect(text(screen.getByTestId("order-detail-id"))).toBe("ORD-B");
    expect(screen.getAllByTestId("order-item")).toHaveLength(2);
    expect(detail).toHaveTextContent("Phoenix");
    expect(detail).toHaveTextContent("$54.32");
    expect(timelineStates()).toEqual([
      ["placed", "done"],
      ["confirmed", "done"],
      ["shipped", "current"],
      ["out-for-delivery", "todo"],
      ["delivered", "todo"],
    ]);
  });

  it("the demo control advances the status step by step and saves it", async () => {
    const { user } = await openDetail(ORDER_A);
    for (const next of STATUSES.slice(1)) {
      await user.click(screen.getByTestId("order-advance"));
      await waitFor(() => expect(status()).toBe(next));
      expect(stored()[0].status).toBe(next);
    }
    expect(screen.queryByTestId("order-advance")).toBeNull();
    expect(screen.queryByTestId("order-cancel")).toBeNull();
    expect(stored()[0].history.map((h) => h.status)).toEqual(expect.arrayContaining(STATUSES.slice(1)));
    expect(timelineStates().at(-1)).toEqual(["delivered", "current"]);
  });

  it("can cancel before shipping", async () => {
    const { user } = await openDetail({ ...ORDER_A, status: "confirmed" });
    await user.click(screen.getByTestId("order-cancel"));
    await waitFor(() => expect(status()).toBe("cancelled"));
    expect(screen.getByTestId("order-cancelled")).toBeInTheDocument();
    expect(screen.queryByTestId("order-cancel")).toBeNull();
    expect(screen.queryByTestId("order-advance")).toBeNull();
    expect(stored()[0].status).toBe("cancelled");
  });

  it("can't cancel once shipped", async () => {
    await openDetail(ORDER_B);
    expect(status()).toBe("shipped");
    expect(screen.queryByTestId("order-cancel")).toBeNull();
    expect(screen.getByTestId("order-advance")).toBeInTheDocument();
  });

  it("buy again adds the order's items to the cart in one update", async () => {
    const { user } = await openDetail(ORDER_B);
    await waitFor(() => expect(text(screen.getByTestId("cart-count"))).toBe("6"));
    await user.click(screen.getByTestId("order-buy-again"));

    await screen.findByTestId("cart-page");
    expect(currentHash()).toBe("#/cart");
    await waitFor(() => expect(text(screen.getByTestId("cart-count"))).toBe("9"));
    const puts = api.requestsTo("PUT", "/carts/:id");
    expect(puts).toHaveLength(1);
    expect(puts[0].path).toBe(`/carts/${STARTING_CART_ID}`);
    const sent = puts[0].body.products.map((p) => [Number(p.id), Number(p.quantity)]).sort((a, b) => a[0] - b[0]);
    expect(sent).toEqual([
      [1, 3],
      [2, 2],
      [6, 1],
      [16, 3],
    ]);
  });

  it("buy again keeps you on the order when the cart update fails", async () => {
    api.fail("PUT", "/carts/:id", 500, { message: "Cart service down" });
    const { user } = await openDetail(ORDER_B);
    await waitFor(() => expect(text(screen.getByTestId("cart-count"))).toBe("6"));
    await user.click(screen.getByTestId("order-buy-again"));
    expect(await screen.findByTestId("cart-action-error")).toHaveTextContent("Cart service down");
    expect(screen.getByTestId("order-detail")).toBeInTheDocument();
    expect(currentHash()).toBe("#/orders/ORD-B");
  });

  it("users only see their own orders", async () => {
    seed([ORDER_A]);
    await renderApp({ path: "/orders", session: SECOND_SESSION });
    await waitForUser("Avery");
    expect(await screen.findByTestId("orders-empty")).toBeInTheDocument();

    window.location.hash = "#/orders/ORD-A";
    expect(await screen.findByTestId("order-not-found")).toBeInTheDocument();
  });

  it("an order placed at checkout shows up in the history", async () => {
    const { user } = await renderApp({ path: "/checkout", session: true });
    await waitFor(() => expect(screen.queryAllByTestId("checkout-item")).toHaveLength(3));
    const address = { name: "Emily Johnson", line1: "1 Main St", city: "Phoenix", state: "AZ", zip: "85001", phone: "6025550100" };
    for (const [field, value] of Object.entries(address)) await user.type(screen.getByTestId(`address-${field}`), value);
    await user.click(screen.getByTestId("place-order"));
    await screen.findByTestId("order-confirmation");
    const id = text(screen.getByTestId("confirmation-order-id"));

    await user.click(screen.getByTestId("nav-orders"));
    await waitFor(() => expect(rows()).toHaveLength(1));
    expect(text(within(rows()[0]).getByTestId("order-row-id"))).toBe(id);
    expect(within(rows()[0]).getByTestId("order-row-status")).toHaveAttribute("data-status", "placed");
    expect(text(within(rows()[0]).getByTestId("order-row-total"))).toBe("$77.76");
  });
});
