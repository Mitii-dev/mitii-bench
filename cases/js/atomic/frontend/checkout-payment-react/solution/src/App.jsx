import React, { useEffect, useMemo, useRef, useState } from "react";

const INITIAL_CART = [
  {
    id: "headphones",
    name: "Wireless Headphones",
    description: "Noise cancellation · Bluetooth",
    price: 129.99,
    quantity: 1,
    stock: 3,
  },
  {
    id: "hub",
    name: "USB-C Hub",
    description: "7-in-1 connectivity",
    price: 49.99,
    quantity: 2,
    stock: 5,
  },
  {
    id: "keyboard",
    name: "Mechanical Keyboard",
    description: "Compact wireless keyboard",
    price: 89.5,
    quantity: 1,
    stock: 4,
  },
];

const ADDRESSES = [
  {
    id: "home",
    name: "Home",
    recipient: "Alex Morgan",
    street: "124 Market Street",
    city: "San Francisco, CA 94103",
  },
  {
    id: "office",
    name: "Office",
    recipient: "Alex Morgan",
    street: "800 Howard Street",
    city: "San Francisco, CA 94103",
  },
];

const INITIAL_METHODS = [
  { id: "visa", label: "Visa", last4: "4242" },
  { id: "mastercard", label: "Mastercard", last4: "0002" },
];

const CURRENCIES = {
  USD: { rate: 1, symbol: "$", name: "US Dollar" },
  EUR: { rate: 0.92, symbol: "€", name: "Euro" },
  INR: { rate: 83.1, symbol: "₹", name: "Indian Rupee" },
};

const DELIVERY_OPTIONS = [
  {
    id: "standard",
    label: "Standard delivery",
    days: "3–5 business days",
    price: 5.99,
  },
  {
    id: "express",
    label: "Express delivery",
    days: "1–2 business days",
    price: 14.99,
  },
];

const TAX_RATE = 0.0825;
const AUTH_CODE = "246810";

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f4f6fa",
    color: "#202b3c",
    fontFamily: "Inter, Arial, sans-serif",
    padding: "32px 18px 60px",
  },
  container: { maxWidth: 1100, margin: "0 auto" },
  header: { marginBottom: 28 },
  eyebrow: {
    color: "#4263c7",
    fontWeight: 700,
    fontSize: 12,
    letterSpacing: 1.3,
    textTransform: "uppercase",
  },
  heading: { fontSize: 30, margin: "8px 0", letterSpacing: -0.8 },
  muted: { color: "#788397", fontSize: 13, lineHeight: 1.6 },
  layout: {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1.65fr) minmax(290px, 0.85fr)",
    gap: 20,
    alignItems: "start",
  },
  panel: {
    background: "#fff",
    border: "1px solid #e4e8ef",
    borderRadius: 14,
    padding: 22,
    marginBottom: 18,
  },
  sectionTitle: { fontSize: 17, margin: "0 0 5px" },
  item: {
    display: "flex",
    alignItems: "center",
    gap: 14,
    padding: "17px 0",
    borderBottom: "1px solid #edf0f4",
  },
  productIcon: {
    width: 54,
    height: 54,
    borderRadius: 12,
    background: "#eef2fa",
    display: "grid",
    placeItems: "center",
    fontSize: 23,
    flexShrink: 0,
  },
  button: {
    border: "1px solid #d9dfeb",
    background: "#fff",
    color: "#26344d",
    borderRadius: 8,
    padding: "9px 12px",
    cursor: "pointer",
    fontWeight: 600,
    fontSize: 13,
  },
  primary: {
    border: 0,
    background: "#3159c9",
    color: "#fff",
    borderRadius: 9,
    padding: "13px 16px",
    cursor: "pointer",
    fontWeight: 700,
    width: "100%",
    fontSize: 14,
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "11px 12px",
    border: "1px solid #d9dfeb",
    borderRadius: 8,
    fontSize: 14,
    background: "#fff",
    color: "#202b3c",
  },
  label: {
    display: "block",
    fontSize: 12,
    fontWeight: 700,
    marginBottom: 7,
    color: "#536078",
  },
  option: {
    display: "flex",
    alignItems: "flex-start",
    gap: 10,
    border: "1px solid #e2e7ef",
    borderRadius: 10,
    padding: 13,
    marginTop: 10,
    cursor: "pointer",
  },
  summaryRow: {
    display: "flex",
    justifyContent: "space-between",
    gap: 12,
    fontSize: 13,
    margin: "13px 0",
  },
  divider: { border: 0, borderTop: "1px solid #e9edf3", margin: "16px 0" },
  badge: {
    display: "inline-block",
    padding: "5px 9px",
    borderRadius: 20,
    background: "#edf1f8",
    fontSize: 11,
    fontWeight: 700,
  },
  error: {
    color: "#b42318",
    background: "#fff1f0",
    border: "1px solid #ffd5d2",
    borderRadius: 8,
    padding: 10,
    fontSize: 13,
    marginTop: 10,
  },
  success: {
    color: "#137447",
    background: "#eaf8f0",
    border: "1px solid #ccebd9",
    borderRadius: 8,
    padding: 12,
    fontSize: 13,
    marginTop: 10,
  },
  modalBackdrop: {
    position: "fixed",
    inset: 0,
    background: "rgba(17, 27, 45, .55)",
    display: "grid",
    placeItems: "center",
    padding: 18,
    zIndex: 10,
  },
  modal: {
    width: "100%",
    maxWidth: 410,
    background: "#fff",
    borderRadius: 15,
    padding: 24,
    boxSizing: "border-box",
    boxShadow: "0 20px 70px rgba(0,0,0,.2)",
  },
};

function formatMoney(amount, currency) {
  const config = CURRENCIES[currency];
  return `${config.symbol}${(amount * config.rate).toFixed(2)}`;
}

function Section({ title, description, children, testId }) {
  return (
    <section style={styles.panel} data-testid={testId}>
      <h2 style={styles.sectionTitle}>{title}</h2>
      {description && (
        <p style={{ ...styles.muted, margin: "5px 0 12px" }}>{description}</p>
      )}
      {children}
    </section>
  );
}

export function App() {
  const [cart, setCart] = useState(INITIAL_CART);
  const [selectedAddress, setSelectedAddress] = useState("home");
  const [delivery, setDelivery] = useState("standard");
  const [currency, setCurrency] = useState("USD");
  const [discountInput, setDiscountInput] = useState("");
  const [discountApplied, setDiscountApplied] = useState(false);
  const [discountMessage, setDiscountMessage] = useState("");
  const [inventoryMessage, setInventoryMessage] = useState("");
  const [methods, setMethods] = useState(INITIAL_METHODS);
  const [selectedMethod, setSelectedMethod] = useState("visa");
  const [newMethodLabel, setNewMethodLabel] = useState("Card");
  const [newMethodLast4, setNewMethodLast4] = useState("");
  const [methodError, setMethodError] = useState("");
  const [showAddMethod, setShowAddMethod] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authCode, setAuthCode] = useState("");
  const [authError, setAuthError] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("idle");
  const [paymentAttempt, setPaymentAttempt] = useState(0);
  const [paymentMessage, setPaymentMessage] = useState("");
  const [receipt, setReceipt] = useState(null);
  const [orderError, setOrderError] = useState("");
  const orderSequence = useRef(1001);

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart],
  );

  const discountAmount = discountApplied ? subtotal * 0.1 : 0;
  const deliveryPrice =
    DELIVERY_OPTIONS.find((option) => option.id === delivery)?.price ?? 0;
  const taxableAmount = subtotal - discountAmount + deliveryPrice;
  const tax = taxableAmount * TAX_RATE;
  const total = taxableAmount + tax;

  const selectedPayment = methods.find(
    (method) => method.id === selectedMethod,
  );
  const selectedDelivery = DELIVERY_OPTIONS.find(
    (option) => option.id === delivery,
  );
  const address = ADDRESSES.find((item) => item.id === selectedAddress);

  const inventoryValid =
    cart.length > 0 &&
    cart.every((item) => item.quantity >= 1 && item.quantity <= item.stock);

  function updateQuantity(id, delta) {
    setCart((current) =>
      current.map((item) => {
        if (item.id !== id) return item;
        return {
          ...item,
          quantity: Math.min(item.stock, Math.max(1, item.quantity + delta)),
        };
      }),
    );
    setInventoryMessage("");
  }

  function removeItem(id) {
    setCart((current) => current.filter((item) => item.id !== id));
    setInventoryMessage("");
  }

  function validateInventory() {
    if (cart.length === 0) {
      setInventoryMessage("Your cart is empty.");
      return false;
    }

    const invalidItems = cart.filter(
      (item) => item.quantity < 1 || item.quantity > item.stock,
    );

    if (invalidItems.length) {
      setInventoryMessage(
        `Insufficient inventory for: ${invalidItems.map((item) => item.name).join(", ")}.`,
      );
      return false;
    }

    setInventoryMessage("All items are available.");
    return true;
  }

  function applyDiscount() {
    if (discountInput.trim().toUpperCase() === "SAVE10") {
      setDiscountApplied(true);
      setDiscountMessage("SAVE10 applied — 10% off merchandise.");
    } else {
      setDiscountApplied(false);
      setDiscountMessage("That discount code is not valid.");
    }
  }

  function addPaymentMethod(event) {
    event.preventDefault();
    const digits = newMethodLast4.trim();

    if (!/^\d{4}$/.test(digits)) {
      setMethodError("Enter exactly four numeric digits.");
      return;
    }

    const id = `card-${digits}-${Date.now()}`;
    const newMethod = {
      id,
      label: newMethodLabel.trim() || "Card",
      last4: digits,
    };

    setMethods((current) => [...current, newMethod]);
    setSelectedMethod(id);
    setNewMethodLast4("");
    setMethodError("");
    setShowAddMethod(false);
  }

  function removePaymentMethod(id) {
    if (methods.length <= 1) return;

    const remaining = methods.filter((method) => method.id !== id);
    setMethods(remaining);

    if (selectedMethod === id) {
      setSelectedMethod(remaining[0].id);
    }
  }

  function beginPayment(attempt) {
    setPaymentAttempt(attempt);
    setPaymentMessage("");
    setPaymentStatus("processing");
  }

  function submitOrder() {
    if (receipt || paymentStatus === "processing") return;

    if (!validateInventory()) {
      setOrderError("Resolve inventory issues before continuing.");
      return;
    }

    if (!selectedAddress || !address) {
      setOrderError("Select a delivery address.");
      return;
    }

    if (!selectedDelivery || !selectedPayment) {
      setOrderError("Select a delivery option and payment method.");
      return;
    }

    setOrderError("");
    setAuthCode("");
    setAuthError("");
    setAuthOpen(true);
  }

  function verifyAuthentication(event) {
    event.preventDefault();

    if (authCode !== AUTH_CODE) {
      setAuthError(
        "Verification failed. Check the six-digit code and try again.",
      );
      return;
    }

    setAuthOpen(false);
    beginPayment(1);
  }

  function retryPayment() {
    if (paymentStatus !== "failed" || receipt) return;
    beginPayment(paymentAttempt + 1);
  }

  useEffect(() => {
    if (paymentStatus !== "processing") return undefined;

    const method = methods.find((item) => item.id === selectedMethod);
    const shouldFail = method?.last4 === "0002" && paymentAttempt === 1;

    const timer = setTimeout(() => {
      if (shouldFail) {
        setPaymentStatus("failed");
        setPaymentMessage(
          "Your payment could not be completed. Your cart has been preserved. Retry to try again.",
        );
        return;
      }

      const orderId = `ORD-${orderSequence.current++}`;
      setReceipt({
        id: orderId,
        address,
        payment: method,
        total,
        currency,
        createdAt: new Date().toLocaleString(),
      });
      setPaymentStatus("succeeded");
      setPaymentMessage("Payment completed successfully.");
    }, 800);

    return () => clearTimeout(timer);
  }, [
    paymentStatus,
    paymentAttempt,
    selectedMethod,
    methods,
    address,
    total,
    currency,
  ]);

  const paymentBusy = paymentStatus === "processing";

  return (
    <main style={styles.page} data-testid="checkout-page">
      <div style={styles.container}>
        <header style={styles.header}>
          <div style={styles.eyebrow}>Secure checkout</div>
          <h1 style={styles.heading}>Complete your order</h1>
          <p style={styles.muted}>
            Review your items, choose delivery, and securely complete payment.
          </p>
        </header>

        <div style={styles.layout}>
          <div>
            <Section
              title="Your cart"
              description="Review quantities and available inventory."
            >
              <div data-testid="cart-review">
                {cart.length === 0 ? (
                  <p style={styles.muted}>Your cart is empty.</p>
                ) : (
                  cart.map((item) => (
                    <div key={item.id} style={styles.item}>
                      <div style={styles.productIcon}>
                        {item.id === "headphones"
                          ? "🎧"
                          : item.id === "hub"
                            ? "🔌"
                            : "⌨️"}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <strong style={{ fontSize: 14 }}>{item.name}</strong>
                        <p style={{ ...styles.muted, margin: "4px 0" }}>
                          {item.description}
                        </p>
                        <span style={{ fontSize: 13, fontWeight: 700 }}>
                          {formatMoney(item.price, currency)}
                        </span>
                        <p style={{ ...styles.muted, margin: "4px 0 0" }}>
                          {item.stock} available
                        </p>
                      </div>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 7,
                        }}
                      >
                        <button
                          type="button"
                          style={styles.button}
                          aria-label={`Decrease ${item.name} quantity`}
                          disabled={
                            item.quantity <= 1 ||
                            paymentBusy ||
                            Boolean(receipt)
                          }
                          onClick={() => updateQuantity(item.id, -1)}
                        >
                          −
                        </button>
                        <strong data-testid={`quantity-${item.id}`}>
                          {item.quantity}
                        </strong>
                        <button
                          type="button"
                          style={styles.button}
                          aria-label={`Increase ${item.name} quantity`}
                          disabled={
                            item.quantity >= item.stock ||
                            paymentBusy ||
                            Boolean(receipt)
                          }
                          onClick={() => updateQuantity(item.id, 1)}
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        style={{ ...styles.button, color: "#b42318" }}
                        aria-label={`Remove ${item.name}`}
                        disabled={paymentBusy || Boolean(receipt)}
                        onClick={() => removeItem(item.id)}
                      >
                        Remove
                      </button>
                    </div>
                  ))
                )}
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginTop: 15,
                }}
              >
                <span style={{ fontSize: 13, fontWeight: 700 }}>
                  Inventory validation
                </span>
                <button
                  type="button"
                  style={styles.button}
                  onClick={validateInventory}
                >
                  Check availability
                </button>
              </div>
              <div
                data-testid="inventory-status"
                role="status"
                style={{
                  ...styles.muted,
                  marginTop: 9,
                  color: inventoryMessage.includes("available")
                    ? "#137447"
                    : "#788397",
                }}
              >
                {inventoryMessage || "Inventory has not been checked yet."}
              </div>
            </Section>

            <Section
              title="Delivery address"
              description="Choose where your order should be delivered."
            >
              <div data-testid="address-selection">
                {ADDRESSES.map((item) => (
                  <label key={item.id} style={styles.option}>
                    <input
                      type="radio"
                      name="address"
                      value={item.id}
                      checked={selectedAddress === item.id}
                      onChange={() => setSelectedAddress(item.id)}
                      disabled={paymentBusy || Boolean(receipt)}
                    />
                    <span>
                      <strong style={{ fontSize: 13 }}>{item.name}</strong>
                      <span style={{ ...styles.muted, display: "block" }}>
                        {item.recipient} · {item.street}, {item.city}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            </Section>

            <Section
              title="Delivery method"
              description="Choose a delivery speed."
            >
              <div data-testid="delivery-options">
                {DELIVERY_OPTIONS.map((option) => (
                  <label key={option.id} style={styles.option}>
                    <input
                      type="radio"
                      name="delivery"
                      value={option.id}
                      checked={delivery === option.id}
                      onChange={() => setDelivery(option.id)}
                      disabled={paymentBusy || Boolean(receipt)}
                    />
                    <span style={{ flex: 1 }}>
                      <strong style={{ fontSize: 13 }}>{option.label}</strong>
                      <span style={{ ...styles.muted, display: "block" }}>
                        {option.days}
                      </span>
                    </span>
                    <strong style={{ fontSize: 13 }}>
                      {formatMoney(option.price, currency)}
                    </strong>
                  </label>
                ))}
              </div>
            </Section>

            <Section title="Discount code">
              <div
                data-testid="discount-section"
                style={{ display: "flex", gap: 9 }}
              >
                <input
                  style={styles.input}
                  aria-label="Discount code"
                  placeholder="Enter discount code"
                  value={discountInput}
                  disabled={paymentBusy || Boolean(receipt)}
                  onChange={(event) => setDiscountInput(event.target.value)}
                />
                <button
                  type="button"
                  style={styles.button}
                  onClick={applyDiscount}
                  disabled={paymentBusy || Boolean(receipt)}
                >
                  Apply
                </button>
              </div>
              {discountMessage && (
                <p
                  role="status"
                  style={{
                    ...styles.muted,
                    color: discountApplied ? "#137447" : "#b42318",
                    marginBottom: 0,
                  }}
                >
                  {discountMessage}
                </p>
              )}
            </Section>

            <Section
              title="Payment method"
              description="Choose or manage a saved payment method."
            >
              <div data-testid="payment-methods">
                {methods.map((method) => (
                  <div
                    key={method.id}
                    style={{ ...styles.option, alignItems: "center" }}
                  >
                    <input
                      type="radio"
                      name="payment"
                      value={method.id}
                      checked={selectedMethod === method.id}
                      onChange={() => setSelectedMethod(method.id)}
                      disabled={paymentBusy || Boolean(receipt)}
                    />
                    <span style={{ flex: 1, fontSize: 13 }}>
                      <strong>{method.label}</strong>
                      <span style={styles.muted}> ···· {method.last4}</span>
                    </span>
                    <button
                      type="button"
                      style={{ ...styles.button, padding: "6px 9px" }}
                      onClick={() => removePaymentMethod(method.id)}
                      disabled={
                        methods.length <= 1 || paymentBusy || Boolean(receipt)
                      }
                      aria-label={`Remove ${method.label} ending ${method.last4}`}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="button"
                style={{ ...styles.button, marginTop: 12 }}
                onClick={() => setShowAddMethod((value) => !value)}
                disabled={paymentBusy || Boolean(receipt)}
              >
                {showAddMethod ? "Cancel" : "＋ Add payment method"}
              </button>

              {showAddMethod && (
                <form
                  onSubmit={addPaymentMethod}
                  style={{ marginTop: 14 }}
                  data-testid="add-payment-method"
                >
                  <label style={styles.label} htmlFor="new-method-label">
                    Card label
                  </label>
                  <input
                    id="new-method-label"
                    style={{ ...styles.input, marginBottom: 12 }}
                    value={newMethodLabel}
                    onChange={(event) => setNewMethodLabel(event.target.value)}
                  />
                  <label style={styles.label} htmlFor="new-method-last4">
                    Last four digits
                  </label>
                  <input
                    id="new-method-last4"
                    style={styles.input}
                    value={newMethodLast4}
                    inputMode="numeric"
                    maxLength={4}
                    onChange={(event) => setNewMethodLast4(event.target.value)}
                  />
                  {methodError && <p style={styles.error}>{methodError}</p>}
                  <button
                    type="submit"
                    style={{ ...styles.button, marginTop: 12 }}
                  >
                    Save payment method
                  </button>
                </form>
              )}
            </Section>
          </div>

          <aside>
            <Section title="Order summary">
              <div style={{ marginBottom: 17 }}>
                <label style={styles.label} htmlFor="currency-selector">
                  Display currency
                </label>
                <select
                  id="currency-selector"
                  data-testid="currency-selector"
                  style={styles.input}
                  value={currency}
                  onChange={(event) => setCurrency(event.target.value)}
                  disabled={paymentBusy || Boolean(receipt)}
                >
                  {Object.entries(CURRENCIES).map(([code, config]) => (
                    <option key={code} value={code}>
                      {code} — {config.name}
                    </option>
                  ))}
                </select>
              </div>

              <div data-testid="order-summary">
                <div style={styles.summaryRow}>
                  <span style={styles.muted}>Merchandise subtotal</span>
                  <strong>{formatMoney(subtotal, currency)}</strong>
                </div>
                <div style={styles.summaryRow}>
                  <span style={styles.muted}>Discount</span>
                  <strong
                    style={{ color: discountApplied ? "#137447" : "inherit" }}
                  >
                    −{formatMoney(discountAmount, currency)}
                  </strong>
                </div>
                <div style={styles.summaryRow}>
                  <span style={styles.muted}>Delivery</span>
                  <strong>{formatMoney(deliveryPrice, currency)}</strong>
                </div>
                <div style={styles.summaryRow}>
                  <span style={styles.muted}>Tax (8.25%)</span>
                  <strong>{formatMoney(tax, currency)}</strong>
                </div>
                <hr style={styles.divider} />
                <div style={{ ...styles.summaryRow, fontSize: 17 }}>
                  <strong>Total</strong>
                  <strong>{formatMoney(total, currency)}</strong>
                </div>
              </div>

              {orderError && <p style={styles.error}>{orderError}</p>}

              <button
                type="button"
                style={{
                  ...styles.primary,
                  marginTop: 15,
                  opacity: paymentBusy || receipt ? 0.55 : 1,
                }}
                onClick={submitOrder}
                disabled={paymentBusy || Boolean(receipt) || cart.length === 0}
              >
                {paymentBusy
                  ? "Processing payment…"
                  : receipt
                    ? "Order completed"
                    : "Continue to payment"}
              </button>
              <p
                style={{
                  ...styles.muted,
                  textAlign: "center",
                  marginBottom: 0,
                }}
              >
                Your payment is simulated securely for this demo.
              </p>
            </Section>

            <Section title="Payment status">
              <div data-testid="payment-status" aria-live="polite">
                <span
                  style={{
                    ...styles.badge,
                    color:
                      paymentStatus === "succeeded"
                        ? "#137447"
                        : paymentStatus === "failed"
                          ? "#b42318"
                          : paymentStatus === "processing"
                            ? "#a15c00"
                            : "#536078",
                  }}
                >
                  {
                    {
                      idle: "Not started",
                      processing: "Processing",
                      failed: "Failed",
                      succeeded: "Paid",
                    }[paymentStatus]
                  }
                </span>
                {paymentMessage && (
                  <p style={styles.muted} role="status">
                    {paymentMessage}
                  </p>
                )}
                {paymentBusy && (
                  <p style={styles.muted}>
                    Attempt {paymentAttempt} · Please wait…
                  </p>
                )}
                {paymentStatus === "failed" && !receipt && (
                  <button
                    type="button"
                    data-testid="retry-payment"
                    style={{ ...styles.primary, marginTop: 8 }}
                    onClick={retryPayment}
                  >
                    Retry payment
                  </button>
                )}
              </div>
            </Section>

            {receipt && (
              <Section title="Order receipt">
                <div data-testid="order-receipt">
                  <div style={styles.success}>
                    Payment successful. Your order is confirmed.
                  </div>
                  <p style={{ fontSize: 13 }}>
                    <strong>Order reference:</strong> {receipt.id}
                  </p>
                  <p style={{ fontSize: 13 }}>
                    <strong>Placed:</strong> {receipt.createdAt}
                  </p>
                  <p style={{ fontSize: 13 }}>
                    <strong>Deliver to:</strong> {receipt.address?.name} —{" "}
                    {receipt.address?.street}, {receipt.address?.city}
                  </p>
                  <p style={{ fontSize: 13 }}>
                    <strong>Payment:</strong> {receipt.payment?.label} ending in{" "}
                    {receipt.payment?.last4}
                  </p>
                  <hr style={styles.divider} />
                  <div style={{ ...styles.summaryRow, fontSize: 17 }}>
                    <strong>Paid</strong>
                    <strong>
                      {formatMoney(receipt.total, receipt.currency)}
                    </strong>
                  </div>
                </div>
              </Section>
            )}
          </aside>
        </div>
      </div>

      {authOpen && (
        <div style={styles.modalBackdrop}>
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-title"
            style={styles.modal}
            data-testid="authentication-dialog"
          >
            <div style={styles.eyebrow}>Payment verification</div>
            <h2 id="auth-title" style={{ fontSize: 21, margin: "8px 0" }}>
              Verify your identity
            </h2>
            <p style={styles.muted}>
              Enter the six-digit verification code to authorize this payment.
            </p>
            <form onSubmit={verifyAuthentication}>
              <label style={styles.label} htmlFor="auth-code">
                Verification code
              </label>
              <input
                id="auth-code"
                style={styles.input}
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={authCode}
                onChange={(event) => setAuthCode(event.target.value)}
                aria-label="Verification code"
              />
              <p style={styles.muted}>Demo code: 246810</p>
              {authError && (
                <p role="alert" style={styles.error}>
                  {authError}
                </p>
              )}
              <button
                type="submit"
                style={{ ...styles.primary, marginTop: 14 }}
              >
                Verify and pay
              </button>
              <button
                type="button"
                style={{ ...styles.button, width: "100%", marginTop: 9 }}
                onClick={() => setAuthOpen(false)}
              >
                Cancel
              </button>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}

