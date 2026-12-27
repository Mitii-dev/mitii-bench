export const SHIPPING_CENTS = 499;
export const EXPRESS_CENTS = 1499;
export const FREE_SHIPPING_FROM = 5000;
export const TAX_PERCENT = 8;

const toCents = (dollars) => Math.round(Number(dollars ?? 0) * 100);

const COUPONS = {
  WELCOME10: { discount: (items) => Math.round(items / 10) },
  SAVE20: {
    minimum: 10000,
    discount: (items) => Math.min(2000, items),
  },
  FREESHIP: { discount: () => 0, freeShipping: true },
};

export const normalizeCoupon = (code) => String(code ?? "").trim().toUpperCase();

/** `$12.34` for 1234 cents; negative values keep the sign in front (`-$1.00`). */
export function formatCents(cents) {
  const sign = cents < 0 ? "-" : "";
  return `${sign}$${(Math.abs(cents) / 100).toFixed(2)}`;
}

/**
 * Order totals in integer cents for DummyJSON cart lines and an optional coupon code.
 * Product discounts come from each line's `discountedTotal`. Express delivery is always $14.99.
 */
export function priceCart(lines, couponCode, { delivery = "standard" } = {}) {
  const subtotal = lines.reduce((sum, line) => sum + toCents(line.price) * Number(line.quantity), 0);
  const items = lines.reduce((sum, line) => sum + toCents(line.discountedTotal), 0);
  const productDiscount = subtotal - items;

  const code = normalizeCoupon(couponCode);
  const rule = code ? COUPONS[code] : null;
  let coupon = null;
  let couponError = null;
  if (code && !rule) couponError = `"${code}" is not a valid coupon.`;
  else if (rule && items === 0) couponError = "Add something to your cart first.";
  else if (rule?.minimum && items < rule.minimum) {
    couponError = `${code} needs ${formatCents(rule.minimum)} or more in your cart.`;
  } else if (rule) coupon = code;

  const couponDiscount = coupon ? rule.discount(items) : 0;
  const freeShipping = items === 0 || items >= FREE_SHIPPING_FROM || Boolean(coupon && rule.freeShipping);
  const standardShipping = freeShipping ? 0 : SHIPPING_CENTS;
  const shipping = delivery === "express" && items > 0 ? EXPRESS_CENTS : standardShipping;
  const taxable = items - couponDiscount;
  const tax = Math.round((taxable * TAX_PERCENT) / 100);

  return {
    subtotal,
    productDiscount,
    couponDiscount,
    shipping,
    tax,
    total: taxable + shipping + tax,
    coupon,
    couponError,
  };
}
