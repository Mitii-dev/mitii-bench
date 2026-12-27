import { useCallback, useState } from "react";
import { normalizeCoupon, priceCart } from "./pricing.js";

export const COUPON_KEY = "shop:coupon";

export function readCoupon() {
  return localStorage.getItem(COUPON_KEY) ?? "";
}

export function writeCoupon(code) {
  if (code) localStorage.setItem(COUPON_KEY, code);
  else localStorage.removeItem(COUPON_KEY);
}

/**
 * The stored coupon plus `apply(code, lines)`: a code is stored only if it's valid for the
 * cart right now. A stored code that stops qualifying stays stored (it applies again later).
 */
export function useCoupon() {
  const [code, setCode] = useState(readCoupon);
  const [applyError, setApplyError] = useState(null);

  const apply = useCallback((input, lines) => {
    const { coupon, couponError } = priceCart(lines, input);
    if (!coupon) {
      setApplyError(couponError ?? "Enter a coupon code.");
      return false;
    }
    writeCoupon(coupon);
    setCode(coupon);
    setApplyError(null);
    return true;
  }, []);

  const remove = useCallback(() => {
    writeCoupon("");
    setCode("");
    setApplyError(null);
  }, []);

  return { code: normalizeCoupon(code), applyError, apply, remove };
}
