import { describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import { buildCart, STARTING_CART_LINES } from "./support/dummyjson.js";
import { renderApp, setupShopTest } from "./support/app.js";

const api = setupShopTest();
const COUPON_KEY = "shop:coupon";
const text = (el) => el.textContent.trim();
const linesOf = (lines) => buildCart({ id: 1, userId: 1, lines }).products;
const PRICING_MODULE = "../src/checkout/pricing.js";

async function loadPricing() {
  vi.resetModules();
  return import(/* @vite-ignore */ PRICING_MODULE);
}

async function openCart(lineCount = 3) {
  const view = await renderApp({ path: "/cart", session: true });
  await waitFor(() => expect(screen.queryAllByTestId("cart-line")).toHaveLength(lineCount));
  return view;
}

async function expectSummary(values) {
  for (const [id, value] of Object.entries(values)) {
    await waitFor(() => expect(text(screen.getByTestId(`summary-${id}`))).toBe(value));
  }
}

async function applyCoupon(user, code) {
  await user.clear(screen.getByTestId("coupon-input"));
  await user.type(screen.getByTestId("coupon-input"), code);
  await user.click(screen.getByTestId("coupon-apply"));
}

describe("step 10: pricing in cents", () => {
  it("prices the cart in integer cents", async () => {
    const { priceCart } = await loadPricing();
    const result = priceCart(linesOf(STARTING_CART_LINES), "");
    expect(result).toMatchObject({
      subtotal: 7594,
      productDiscount: 394,
      couponDiscount: 0,
      shipping: 0,
      tax: 576,
      total: 7776,
      coupon: null,
      couponError: null,
    });
    for (const key of ["subtotal", "productDiscount", "couponDiscount", "shipping", "tax", "total"]) {
      expect(Number.isInteger(result[key])).toBe(true);
    }
  });

  it("charges $4.99 shipping under $50 and nothing for an empty cart", async () => {
    const { priceCart } = await loadPricing();
    expect(priceCart(linesOf([{ id: 1, quantity: 1 }]), "")).toMatchObject({
      subtotal: 999,
      productDiscount: 99,
      shipping: 499,
      tax: 72,
      total: 1471,
    });
    expect(priceCart([], "")).toMatchObject({ subtotal: 0, shipping: 0, tax: 0, total: 0 });
  });

  it("WELCOME10 takes 10% off the discounted items, before tax", async () => {
    const { priceCart } = await loadPricing();
    expect(priceCart(linesOf(STARTING_CART_LINES), "  welcome10 ")).toMatchObject({
      couponDiscount: 720,
      shipping: 0,
      tax: 518,
      total: 6998,
      coupon: "WELCOME10",
      couponError: null,
    });
  });

  it("SAVE20 takes $20 off from $100 and is refused below", async () => {
    const { priceCart } = await loadPricing();
    expect(priceCart(linesOf([{ id: 7, quantity: 1 }]), "SAVE20")).toMatchObject({
      subtotal: 12999,
      couponDiscount: 2000,
      tax: 712,
      total: 9612,
      coupon: "SAVE20",
    });
    const below = priceCart(linesOf(STARTING_CART_LINES), "SAVE20");
    expect(below).toMatchObject({ couponDiscount: 0, coupon: null, total: 7776 });
    expect(below.couponError).toEqual(expect.any(String));
  });

  it("FREESHIP removes shipping; unknown codes are refused", async () => {
    const { priceCart } = await loadPricing();
    expect(priceCart(linesOf([{ id: 1, quantity: 1 }]), "FREESHIP")).toMatchObject({
      couponDiscount: 0,
      shipping: 0,
      total: 972,
      coupon: "FREESHIP",
    });
    const unknown = priceCart(linesOf(STARTING_CART_LINES), "BOGUS");
    expect(unknown).toMatchObject({ coupon: null, couponDiscount: 0, total: 7776 });
    expect(unknown.couponError).toEqual(expect.any(String));
  });
});

describe("step 10: cart summary and coupons", () => {
  it("shows the order summary on the cart page", async () => {
    await openCart();
    await expectSummary({
      subtotal: "$75.94",
      discount: "-$3.94",
      shipping: "Free",
      tax: "$5.76",
      total: "$77.76",
    });
    expect(screen.queryByTestId("summary-coupon")).toBeNull();
  });

  it("applies a coupon, stores it and survives a reload", async () => {
    const { user } = await openCart();
    await applyCoupon(user, "welcome10");
    await expectSummary({ coupon: "-$7.20", tax: "$5.18", total: "$69.98" });
    expect(screen.getByTestId("coupon-applied")).toHaveTextContent("WELCOME10");
    expect(localStorage.getItem(COUPON_KEY)).toBe("WELCOME10");

    cleanup();
    await openCart();
    await expectSummary({ coupon: "-$7.20", total: "$69.98" });
  });

  it("refuses an unknown coupon without storing it", async () => {
    const { user } = await openCart();
    await applyCoupon(user, "NOPE");
    expect(await screen.findByTestId("coupon-error")).toBeInTheDocument();
    expect(screen.queryByTestId("summary-coupon")).toBeNull();
    expect(localStorage.getItem(COUPON_KEY)).toBeNull();
    await expectSummary({ total: "$77.76" });
  });

  it("removes a coupon", async () => {
    localStorage.setItem(COUPON_KEY, "WELCOME10");
    const { user } = await openCart();
    await expectSummary({ total: "$69.98" });
    await user.click(screen.getByTestId("coupon-remove"));
    await expectSummary({ total: "$77.76" });
    expect(screen.queryByTestId("summary-coupon")).toBeNull();
    expect(localStorage.getItem(COUPON_KEY)).toBeNull();
  });

  it("SAVE20 stops applying when the cart drops under $100 and comes back above it", async () => {
    api.setCart(1, [{ id: 6, quantity: 3 }]);
    const { user } = await openCart(1);
    await applyCoupon(user, "SAVE20");
    await expectSummary({ coupon: "-$20.00" });

    await user.click(screen.getByTestId("qty-decrease"));
    await waitFor(() => expect(text(screen.getByTestId("cart-line-qty"))).toBe("2"));
    expect(await screen.findByTestId("coupon-error")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByTestId("summary-coupon")).toBeNull());
    expect(localStorage.getItem(COUPON_KEY)).toBe("SAVE20");

    await user.click(screen.getByTestId("qty-increase"));
    await expectSummary({ coupon: "-$20.00" });
    expect(screen.queryByTestId("coupon-error")).toBeNull();
  });

  it("charges shipping on small carts unless FREESHIP is used", async () => {
    api.setCart(1, [{ id: 1, quantity: 1 }]);
    const { user } = await openCart(1);
    await expectSummary({ shipping: "$4.99", total: "$14.71" });
    await applyCoupon(user, "FREESHIP");
    await expectSummary({ shipping: "Free", total: "$9.72" });
    expect(within(screen.getByTestId("cart-page")).queryByTestId("summary-coupon")).toBeNull();
  });

  it("coupons never call the API", async () => {
    const { user } = await openCart();
    const before = api.requests.length;
    await applyCoupon(user, "WELCOME10");
    await expectSummary({ total: "$69.98" });
    await user.click(screen.getByTestId("coupon-remove"));
    await expectSummary({ total: "$77.76" });
    expect(api.requests.slice(before)).toEqual([]);
  });
});
