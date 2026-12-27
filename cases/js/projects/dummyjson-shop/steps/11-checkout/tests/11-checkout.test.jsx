import { describe, expect, it } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { STARTING_CART_ID } from "./support/dummyjson.js";
import { CART_KEY, currentHash, readJson, renderApp, setupShopTest } from "./support/app.js";

const api = setupShopTest();
const ORDERS_KEY = "shop:orders:1";
const COUPON_KEY = "shop:coupon";
const text = (el) => el.textContent.trim();
const orders = () => readJson(ORDERS_KEY) ?? [];
const FIELDS = ["name", "line1", "city", "state", "zip", "phone"];
const ADDRESS = {
  name: "Emily Johnson",
  line1: "1 Main St",
  city: "Phoenix",
  state: "AZ",
  zip: "85001",
  phone: "(602) 555-0100",
};

async function openCheckout() {
  const view = await renderApp({ path: "/checkout", session: true });
  await screen.findByTestId("checkout-page");
  await waitFor(() => expect(screen.queryAllByTestId("checkout-item")).toHaveLength(3));
  return view;
}

async function fillAddress(user, values = ADDRESS) {
  for (const [field, value] of Object.entries(values)) {
    const input = screen.getByTestId(`address-${field}`);
    await user.clear(input);
    if (value) await user.type(input, value);
  }
}

async function placeWith(user, scenario = "success") {
  await user.selectOptions(screen.getByTestId("payment-scenario"), scenario);
  await user.click(screen.getByTestId("place-order"));
}

async function expectCartCount(value) {
  await waitFor(() => expect(text(screen.getByTestId("cart-count"))).toBe(String(value)));
}

describe("step 11: checkout", () => {
  it("is only for logged-in users", async () => {
    await renderApp({ path: "/checkout" });
    await screen.findByTestId("login-page");
    expect(currentHash()).toBe("#/login");
  });

  it("is reached from the cart and shows the items and summary", async () => {
    const { user } = await renderApp({ path: "/cart", session: true });
    await waitFor(() => expect(screen.queryAllByTestId("cart-line")).toHaveLength(3));
    await user.click(screen.getByTestId("checkout-link"));
    await screen.findByTestId("checkout-page");
    expect(currentHash()).toBe("#/checkout");
    await waitFor(() => expect(screen.queryAllByTestId("checkout-item")).toHaveLength(3));
    expect(text(screen.getByTestId("summary-total"))).toBe("$77.76");
  });

  it("shows an empty state when the cart is empty", async () => {
    api.setCart(1, null);
    await renderApp({ path: "/checkout", session: true });
    expect(await screen.findByTestId("checkout-empty")).toBeInTheDocument();
    expect(screen.queryByTestId("place-order")).toBeNull();
  });

  it("requires every address field", async () => {
    const { user } = await openCheckout();
    await user.click(screen.getByTestId("place-order"));
    for (const field of FIELDS) expect(await screen.findByTestId(`error-${field}`)).toBeInTheDocument();
    expect(api.requestsTo("PUT", "/carts/:id")).toHaveLength(0);
    expect(orders()).toEqual([]);
  });

  it("checks the ZIP code and phone number format", async () => {
    const { user } = await openCheckout();
    await fillAddress(user, { ...ADDRESS, zip: "85O01", phone: "555-01" });
    await placeWith(user);
    expect(await screen.findByTestId("error-zip")).toBeInTheDocument();
    expect(screen.getByTestId("error-phone")).toBeInTheDocument();
    for (const field of ["name", "line1", "city", "state"]) expect(screen.queryByTestId(`error-${field}`)).toBeNull();
    expect(orders()).toEqual([]);
  });

  it("never asks for card details", async () => {
    await openCheckout();
    expect(document.querySelectorAll('input[autocomplete^="cc-"]')).toHaveLength(0);
    expect(screen.queryByLabelText(/card number|cvv|cvc|expir/i)).toBeNull();
    expect(screen.queryByPlaceholderText(/card|cvv|cvc|mm\s*\/\s*yy/i)).toBeNull();
  });

  it("express delivery costs $14.99", async () => {
    const { user } = await openCheckout();
    expect(text(screen.getByTestId("summary-shipping"))).toBe("Free");
    await user.click(screen.getByTestId("delivery-express"));
    await waitFor(() => expect(text(screen.getByTestId("summary-shipping"))).toBe("$14.99"));
    expect(text(screen.getByTestId("summary-total"))).toBe("$92.75");
    await user.click(screen.getByTestId("delivery-standard"));
    await waitFor(() => expect(text(screen.getByTestId("summary-total"))).toBe("$77.76"));
  });

  it("places one order, empties the cart and shows the confirmation", async () => {
    const { user } = await openCheckout();
    await fillAddress(user);
    await placeWith(user, "success");

    const confirmation = await screen.findByTestId("order-confirmation");
    const [order] = orders();
    expect(orders()).toHaveLength(1);
    expect(order.id).toMatch(/^ORD-/);
    expect(text(screen.getByTestId("confirmation-order-id"))).toBe(order.id);
    expect(currentHash()).toBe(`#/order-confirmation/${order.id}`);
    expect(confirmation).toHaveTextContent("$77.76");

    expect(order).toMatchObject({
      userId: 1,
      status: "placed",
      delivery: "standard",
      address: expect.objectContaining({ name: ADDRESS.name, city: ADDRESS.city, zip: ADDRESS.zip }),
      pricing: expect.objectContaining({ subtotal: 7594, total: 7776 }),
    });
    expect(Date.parse(order.createdAt)).not.toBeNaN();
    expect(order.items.map((i) => [Number(i.id), Number(i.quantity)])).toEqual([
      [1, 2],
      [6, 1],
      [16, 3],
    ]);

    const put = api.lastRequest("PUT", "/carts/:id");
    expect(put.path).toBe(`/carts/${STARTING_CART_ID}`);
    expect(put.body.merge).not.toBe(true);
    expect(put.body.products).toEqual([]);
    await expectCartCount(0);
    expect(readJson(CART_KEY).products).toEqual([]);
  });

  it("uses the coupon and clears it after the order", async () => {
    localStorage.setItem(COUPON_KEY, "WELCOME10");
    const { user } = await openCheckout();
    await waitFor(() => expect(text(screen.getByTestId("summary-total"))).toBe("$69.98"));
    await fillAddress(user);
    await placeWith(user);
    await screen.findByTestId("order-confirmation");
    expect(orders()[0]).toMatchObject({ coupon: "WELCOME10", pricing: expect.objectContaining({ couponDiscount: 720, total: 6998 }) });
    expect(localStorage.getItem(COUPON_KEY)).toBeNull();
  });

  it("a declined payment changes nothing and can be retried", async () => {
    const { user } = await openCheckout();
    await fillAddress(user);
    await placeWith(user, "declined");
    expect(await screen.findByTestId("payment-error")).toHaveTextContent(/declined/i);
    expect(api.requestsTo("PUT", "/carts/:id")).toHaveLength(0);
    expect(orders()).toEqual([]);
    await expectCartCount(6);

    await placeWith(user, "success");
    await screen.findByTestId("order-confirmation");
    expect(orders()).toHaveLength(1);
  });

  it("explains insufficient funds", async () => {
    const { user } = await openCheckout();
    await fillAddress(user);
    await placeWith(user, "insufficient-funds");
    expect(await screen.findByTestId("payment-error")).toHaveTextContent(/insufficient/i);
    expect(orders()).toEqual([]);
  });

  it("can't place the same order twice", async () => {
    const release = api.hold("PUT", "/carts/:id");
    const { user } = await openCheckout();
    await fillAddress(user);
    await user.selectOptions(screen.getByTestId("payment-scenario"), "success");
    const button = screen.getByTestId("place-order");
    await user.click(button);
    await waitFor(() => expect(button).toBeDisabled());
    await user.click(button);
    release();
    await screen.findByTestId("order-confirmation");
    expect(orders()).toHaveLength(1);
    expect(api.requestsTo("PUT", "/carts/:id")).toHaveLength(1);
  });

  it("saves no order when emptying the cart fails", async () => {
    api.fail("PUT", "/carts/:id", 503, { message: "Cart service unavailable" });
    const { user } = await openCheckout();
    await fillAddress(user);
    await placeWith(user);
    expect(await screen.findByTestId("checkout-error")).toBeInTheDocument();
    expect(orders()).toEqual([]);
    await expectCartCount(6);
    expect(screen.getByTestId("place-order")).toBeEnabled();
  });
});
