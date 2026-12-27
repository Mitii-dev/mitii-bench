import { useCart } from "../cart/CartContext.jsx";
import { useCoupon } from "../checkout/coupon.js";
import { priceCart } from "../checkout/pricing.js";
import { CouponForm } from "../components/CouponForm.jsx";
import { OrderSummary } from "../components/OrderSummary.jsx";
import { formatPrice } from "../format.js";

export function CartPage() {
  const { status, cart, error, reload, pending, setQuantity, removeItem } = useCart();

  return (
    <section data-testid="cart-page">
      <h1>Cart</h1>
      {(status === "loading" || status === "idle") && (
        <p className="muted" data-testid="cart-loading">
          Loading your cart…
        </p>
      )}
      {status === "error" && (
        <div className="error" data-testid="cart-error" role="alert">
          <p>{error}</p>
          <button type="button" data-testid="cart-retry" onClick={reload}>
            Retry
          </button>
        </div>
      )}
      {status === "ready" && (!cart || cart.products.length === 0) && (
        <p className="muted" data-testid="cart-empty">
          Your cart is empty. <a href="#/products">Browse products</a>
        </p>
      )}
      {status === "ready" && cart?.products.length > 0 && (
        <>
          <ul className="cart-lines">
            {cart.products.map((line) => (
              <li key={line.id} className="cart-line" data-testid="cart-line">
                <a href={`#/products/${line.id}`} data-testid="cart-line-title">
                  {line.title}
                </a>
                <span>{formatPrice(line.price)}</span>
                <span className="qty">
                  <button
                    type="button"
                    data-testid="qty-decrease"
                    aria-label="Decrease quantity"
                    disabled={pending || line.quantity <= 1}
                    onClick={() => setQuantity(line.id, line.quantity - 1)}
                  >
                    −
                  </button>
                  <span data-testid="cart-line-qty">{line.quantity}</span>
                  <button
                    type="button"
                    data-testid="qty-increase"
                    aria-label="Increase quantity"
                    disabled={pending}
                    onClick={() => setQuantity(line.id, line.quantity + 1)}
                  >
                    +
                  </button>
                </span>
                <button type="button" data-testid="remove-line" disabled={pending} onClick={() => removeItem(line.id)}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
          <p className="cart-summary">
            Items: <strong data-testid="cart-total">{formatPrice(cart.discountedTotal)}</strong>
          </p>
          <CartPricing lines={cart.products} />
        </>
      )}
    </section>
  );
}

function CartPricing({ lines }) {
  const { code, applyError, apply, remove } = useCoupon();
  const pricing = priceCart(lines, code);
  return (
    <>
      <CouponForm
        code={code}
        error={applyError ?? (code ? pricing.couponError : null)}
        onApply={(input) => apply(input, lines)}
        onRemove={remove}
      />
      <OrderSummary pricing={pricing} />
      <a className="button" data-testid="checkout-link" href="#/checkout">
        Proceed to checkout
      </a>
    </>
  );
}
