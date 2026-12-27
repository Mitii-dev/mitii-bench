import { useRef, useState } from "react";
import { defaultAddress } from "../account/addresses.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { useCart } from "../cart/CartContext.jsx";
import { ADDRESS_FIELDS, cleanAddress, EMPTY_ADDRESS, validateAddress } from "../checkout/address.js";
import { readCoupon, writeCoupon } from "../checkout/coupon.js";
import { PAYMENT_SCENARIOS, simulatePayment } from "../checkout/payment.js";
import { formatCents, priceCart } from "../checkout/pricing.js";
import { OrderSummary } from "../components/OrderSummary.jsx";
import { formatPrice } from "../format.js";
import { addOrder, newOrderId } from "../orders/storage.js";
import { navigate } from "../router.js";

const DELIVERY = [
  { value: "standard", label: "Standard (3-5 days)", note: "$4.99, free from $50.00" },
  { value: "express", label: "Express (1-2 days)", note: formatCents(1499) },
];

export function CheckoutPage() {
  const { user } = useAuth();
  const { status, cart, emptyCart } = useCart();
  const [address, setAddress] = useState(() => {
    const saved = defaultAddress(user.id);
    return saved ? { ...EMPTY_ADDRESS, ...cleanAddress(saved) } : EMPTY_ADDRESS;
  });
  const [errors, setErrors] = useState({});
  const [delivery, setDelivery] = useState("standard");
  const [scenario, setScenario] = useState("success");
  const [busy, setBusy] = useState(false);
  const [paymentError, setPaymentError] = useState(null);
  const [checkoutError, setCheckoutError] = useState(null);
  const busyRef = useRef(false);

  if (status !== "ready") return <p className="muted">Loading your cart…</p>;
  const lines = cart?.products ?? [];
  if (lines.length === 0) {
    return (
      <section data-testid="checkout-page">
        <h1>Checkout</h1>
        <p className="muted" data-testid="checkout-empty">
          Your cart is empty. <a href="#/products">Browse products</a>
        </p>
      </section>
    );
  }

  const coupon = readCoupon();
  const pricing = priceCart(lines, coupon, { delivery });

  async function placeOrder(event) {
    event.preventDefault();
    if (busyRef.current) return;
    const found = validateAddress(address);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    busyRef.current = true;
    setBusy(true);
    setPaymentError(null);
    setCheckoutError(null);
    const items = lines.map(({ id, title, price, quantity, discountedTotal, thumbnail }) => ({
      id,
      title,
      price,
      quantity,
      discountedTotal,
      thumbnail,
    }));
    try {
      await simulatePayment(scenario);
    } catch (error) {
      setPaymentError(error.message);
      busyRef.current = false;
      setBusy(false);
      return;
    }
    if (!(await emptyCart())) {
      setCheckoutError("We couldn't place your order. You were not charged; please try again.");
      busyRef.current = false;
      setBusy(false);
      return;
    }
    const order = {
      id: newOrderId(),
      userId: user.id,
      createdAt: new Date().toISOString(),
      status: "placed",
      items,
      address: cleanAddress(address),
      delivery,
      coupon: pricing.coupon,
      pricing,
    };
    addOrder(user.id, order);
    writeCoupon("");
    navigate(`/order-confirmation/${order.id}`);
  }

  return (
    <section data-testid="checkout-page">
      <h1>Checkout</h1>
      <form className="checkout" onSubmit={placeOrder} noValidate>
        <fieldset>
          <legend>Shipping address</legend>
          {ADDRESS_FIELDS.map(({ key, label, autoComplete }) => (
            <label key={key}>
              {label}
              <input
                data-testid={`address-${key}`}
                autoComplete={autoComplete}
                value={address[key]}
                aria-invalid={Boolean(errors[key])}
                onChange={(e) => setAddress((prev) => ({ ...prev, [key]: e.target.value }))}
              />
              {errors[key] && (
                <span className="error" data-testid={`error-${key}`}>
                  {errors[key]}
                </span>
              )}
            </label>
          ))}
        </fieldset>

        <fieldset>
          <legend>Delivery</legend>
          {DELIVERY.map((option) => (
            <label key={option.value}>
              <input
                type="radio"
                name="delivery"
                data-testid={`delivery-${option.value}`}
                value={option.value}
                checked={delivery === option.value}
                onChange={() => setDelivery(option.value)}
              />
              {option.label} <span className="muted">{option.note}</span>
            </label>
          ))}
        </fieldset>

        <fieldset>
          <legend>Payment (demo)</legend>
          <p className="muted">This shop never asks for card details. Pick what the demo payment should do.</p>
          <select
            data-testid="payment-scenario"
            aria-label="Demo payment result"
            value={scenario}
            onChange={(e) => setScenario(e.target.value)}
          >
            {PAYMENT_SCENARIOS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          {paymentError && (
            <p className="error" data-testid="payment-error" role="alert">
              {paymentError}
            </p>
          )}
        </fieldset>

        <ul className="checkout-items">
          {lines.map((line) => (
            <li key={line.id} data-testid="checkout-item">
              {line.title} × {line.quantity} <span>{formatPrice(line.discountedTotal)}</span>
            </li>
          ))}
        </ul>
        <OrderSummary pricing={pricing} />

        {checkoutError && (
          <p className="error" data-testid="checkout-error" role="alert">
            {checkoutError}
          </p>
        )}
        <button type="submit" data-testid="place-order" disabled={busy}>
          {busy ? "Placing order…" : `Place order · ${formatCents(pricing.total)}`}
        </button>
      </form>
    </section>
  );
}
