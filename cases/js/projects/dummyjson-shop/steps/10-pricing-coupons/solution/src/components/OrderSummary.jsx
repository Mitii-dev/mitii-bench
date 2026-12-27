import { formatCents } from "../checkout/pricing.js";

export function OrderSummary({ pricing }) {
  return (
    <dl className="order-summary" data-testid="order-summary">
      <dt>Subtotal</dt>
      <dd data-testid="summary-subtotal">{formatCents(pricing.subtotal)}</dd>
      <dt>Product discounts</dt>
      <dd data-testid="summary-discount">{formatCents(-pricing.productDiscount)}</dd>
      {pricing.couponDiscount > 0 && (
        <>
          <dt>Coupon {pricing.coupon}</dt>
          <dd data-testid="summary-coupon">{formatCents(-pricing.couponDiscount)}</dd>
        </>
      )}
      <dt>Shipping</dt>
      <dd data-testid="summary-shipping">{pricing.shipping === 0 ? "Free" : formatCents(pricing.shipping)}</dd>
      <dt>Tax</dt>
      <dd data-testid="summary-tax">{formatCents(pricing.tax)}</dd>
      <dt>Total</dt>
      <dd data-testid="summary-total">
        <strong>{formatCents(pricing.total)}</strong>
      </dd>
    </dl>
  );
}
