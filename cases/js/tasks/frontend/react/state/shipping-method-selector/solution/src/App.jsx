import { useMemo, useState } from "react";
import {
  SHIPPING_METHODS,
  ADDRESSES,
  DELIVERY_SLOTS,
  PICKUP_SLOTS,
  PROMO_CODES,
  ORDER_SUBTOTAL,
  TAX_RATE,
  FREE_SHIPPING_THRESHOLD,
} from "../src/shippingMethods.js";
import "./App.css";

function formatCurrency(amount) {
  return `$${amount.toFixed(2)}`;
}

function getAvailableDates(method) {
  const today = new Date();
  const count = method.id === "same-day" ? 1 : 5;

  return Array.from({ length: count }, (_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() + method.days + index);

    return date.toISOString().split("T")[0];
  });
}

function formatDate(date) {
  if (!date) return "";

  return new Date(`${date}T12:00:00`).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function isAddressValid(address) {
  return Boolean(
    address.fullName?.trim() &&
    address.street?.trim() &&
    address.city?.trim() &&
    address.postalCode?.trim() &&
    address.country?.trim(),
  );
}

function getShippingEligibility(method, address) {
  if (method.id === "express") {
    return address.country === "India";
  }

  if (method.id === "same-day") {
    return (
      address.country === "India" &&
      ["Bengaluru", "Mumbai"].includes(address.city)
    );
  }

  return true;
}

function getShippingCost(method, subtotal, address) {
  if (method.id === "pickup") return 0;

  if (subtotal >= FREE_SHIPPING_THRESHOLD) {
    return 0;
  }

  if (!getShippingEligibility(method, address)) {
    return 0;
  }

  return method.cost;
}

export function App() {
  const [addressId, setAddressId] = useState("home");
  const [address, setAddress] = useState({
    fullName: "Dyer",
    street: ADDRESSES[0].street,
    city: ADDRESSES[0].city,
    postalCode: ADDRESSES[0].postalCode,
    country: ADDRESSES[0].country,
  });

  const [newAddress, setNewAddress] = useState(false);
  const [selectedMethodId, setSelectedMethodId] = useState("standard");
  const [deliveryDate, setDeliveryDate] = useState("");
  const [deliverySlot, setDeliverySlot] = useState("");
  const [pickupSlot, setPickupSlot] = useState("");
  const [promoInput, setPromoInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [promoMessage, setPromoMessage] = useState("");
  const [addressMessage, setAddressMessage] = useState("");
  const [schedulingError, setSchedulingError] = useState("");
  const [checkoutMessage, setCheckoutMessage] = useState("");
  const [confirmed, setConfirmed] = useState(false);

  const selectedMethod = SHIPPING_METHODS.find(
    (method) => method.id === selectedMethodId,
  );

  const eligible = getShippingEligibility(selectedMethod, address);

  const availableDates = useMemo(
    () => getAvailableDates(selectedMethod),
    [selectedMethod],
  );

  const shippingCost = getShippingCost(selectedMethod, ORDER_SUBTOTAL, address);

  const discountAmount = appliedPromo
    ? Math.min(
        ORDER_SUBTOTAL,
        appliedPromo.type === "percentage"
          ? (ORDER_SUBTOTAL * appliedPromo.value) / 100
          : appliedPromo.value,
      )
    : 0;

  const taxableAmount = Math.max(0, ORDER_SUBTOTAL - discountAmount);

  const taxAmount = (taxableAmount + shippingCost) * TAX_RATE;

  const orderTotal = taxableAmount + shippingCost + taxAmount;

  const addressValid = isAddressValid(address);

  const scheduleValid =
    selectedMethod.id === "pickup"
      ? Boolean(pickupSlot)
      : Boolean(deliveryDate && deliverySlot);

  const checkoutValid = addressValid && eligible && scheduleValid;

  function selectAddress(id) {
    setAddressId(id);
    setNewAddress(false);
    setAddressMessage("");
    setCheckoutMessage("");
    setDeliveryDate("");
    setDeliverySlot("");
    setPickupSlot("");

    const saved = ADDRESSES.find((item) => item.id === id);

    if (saved) {
      setAddress({
        fullName: saved.name,
        street: saved.street,
        city: saved.city,
        postalCode: saved.postalCode,
        country: saved.country,
      });
    }
  }

  function updateAddress(field, value) {
    setAddress((previous) => ({
      ...previous,
      [field]: value,
    }));

    setAddressMessage("");
    setCheckoutMessage("");
    setDeliveryDate("");
    setDeliverySlot("");
    setPickupSlot("");
  }

  function selectMethod(method) {
    if (!getShippingEligibility(method, address)) return;

    setSelectedMethodId(method.id);
    setDeliveryDate("");
    setDeliverySlot("");
    setPickupSlot("");
    setSchedulingError("");
    setCheckoutMessage("");
  }

  function applyPromo() {
    const code = promoInput.trim().toUpperCase();
    const promo = PROMO_CODES[code];

    if (!promo) {
      setPromoMessage("Invalid promo code. Please try again.");
      return;
    }

    setAppliedPromo(promo);
    setPromoInput(code);
    setPromoMessage(`${code} applied successfully!`);
  }

  function removePromo() {
    setAppliedPromo(null);
    setPromoInput("");
    setPromoMessage("Promo code removed.");
  }

  function handleCheckout() {
    if (!addressValid) {
      setAddressMessage("Please complete all required address fields.");
      setCheckoutMessage("Please enter a valid delivery address.");
      return;
    }

    if (!eligible) {
      setCheckoutMessage(
        "The selected shipping method is unavailable for this address.",
      );
      return;
    }

    if (!scheduleValid) {
      setSchedulingError("Please select a date and time slot.");
      setCheckoutMessage("Please complete your scheduling details.");
      return;
    }

    setCheckoutMessage("");
    setConfirmed(true);
  }

  function continueShopping() {
    setConfirmed(false);
    setSelectedMethodId("standard");
    setDeliveryDate("");
    setDeliverySlot("");
    setPickupSlot("");
    setAppliedPromo(null);
    setPromoInput("");
    setPromoMessage("");
    setCheckoutMessage("");
  }

  if (confirmed) {
    return (
      <main className="app-shell">
        <section className="confirmation-card" data-testid="order-confirmation">
          <div className="success-icon">✓</div>
          <h1>Order Confirmed!</h1>
          <p>Your checkout was completed successfully.</p>

          <div className="confirmation-details">
            <div>
              <span>Shipping Method</span>
              <strong data-testid="confirmation-shipping-method">
                {selectedMethod.name}
              </strong>
            </div>

            <div>
              <span>Delivery Estimate</span>
              <strong data-testid="confirmation-delivery-estimate">
                {selectedMethod.id === "pickup"
                  ? `Pickup on ${formatDate(new Date().toISOString().split("T")[0])}, ${pickupSlot}`
                  : `${formatDate(deliveryDate)}, ${deliverySlot}`}
              </strong>
            </div>

            <div>
              <span>Delivery Address</span>
              <strong data-testid="confirmation-address">
                {address.fullName}, {address.street}, {address.city},{" "}
                {address.postalCode}, {address.country}
              </strong>
            </div>

            <div>
              <span>Order Total</span>
              <strong data-testid="confirmation-total">
                {formatCurrency(orderTotal)}
              </strong>
            </div>
          </div>

          <button
            data-testid="continue-shopping"
            className="primary-button"
            onClick={continueShopping}
          >
            Continue Shopping
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <header className="page-header">
        <div>
          <p className="eyebrow">CHECKOUT CONFIGURATION</p>
          <h1>Shipping & Checkout</h1>
          <p>Configure your delivery and complete your order.</p>
        </div>

        <div className="secure-label">🔒 Secure Checkout</div>
      </header>

      <div className="checkout-layout">
        <div className="checkout-content">
          <section className="panel" data-testid="shipping-methods">
            <h2>Shipping Method</h2>
            <p className="section-description">
              Select the delivery option that works best for you.
            </p>

            <div className="shipping-list">
              {SHIPPING_METHODS.map((method) => {
                const available = getShippingEligibility(method, address);

                const cost = getShippingCost(method, ORDER_SUBTOTAL, address);

                return (
                  <label
                    key={method.id}
                    className={`shipping-option ${
                      selectedMethodId === method.id ? "selected" : ""
                    } ${!available ? "unavailable" : ""}`}
                    data-testid={`shipping-method-${method.id}`}
                  >
                    <input
                      type="radio"
                      name="shipping-method"
                      value={method.id}
                      checked={selectedMethodId === method.id}
                      disabled={!available}
                      onChange={() => selectMethod(method)}
                    />

                    <div className="shipping-info">
                      <strong>{method.name}</strong>

                      <span data-testid={`delivery-estimate-${method.id}`}>
                        {method.estimate}
                      </span>

                      {!available && (
                        <span
                          className="error-text"
                          data-testid={`shipping-unavailable-${method.id}`}
                        >
                          Not available for this address
                        </span>
                      )}
                    </div>

                    <strong data-testid={`shipping-cost-${method.id}`}>
                      {cost === 0 ? "FREE" : formatCurrency(cost)}
                    </strong>
                  </label>
                );
              })}
            </div>

            <p data-testid="selected-shipping-method">
              Selected: {selectedMethod.name}
            </p>

            <p data-testid="shipping-eligibility">
              {eligible
                ? "Your address is eligible for this shipping method."
                : "This shipping method is not available for your address."}
            </p>

            <p data-testid="shipping-rules-message">
              {selectedMethod.id === "pickup"
                ? "Store Pickup is free and does not require a delivery address."
                : !eligible
                  ? "Choose another shipping method or update your address."
                  : ORDER_SUBTOTAL >= FREE_SHIPPING_THRESHOLD
                    ? "Your order qualifies for free shipping!"
                    : `Add ${formatCurrency(
                        FREE_SHIPPING_THRESHOLD - ORDER_SUBTOTAL,
                      )} to qualify for free shipping.`}
            </p>

            <label className="threshold-control">
              Free Shipping Threshold
              <input
                type="number"
                min="0"
                data-testid="free-shipping-threshold"
                value={FREE_SHIPPING_THRESHOLD}
                readOnly
              />
            </label>

            <p data-testid="free-shipping-message">
              {ORDER_SUBTOTAL >= FREE_SHIPPING_THRESHOLD
                ? "Free shipping unlocked!"
                : `Free shipping on orders of ${formatCurrency(
                    FREE_SHIPPING_THRESHOLD,
                  )} or more.`}
            </p>
          </section>

          <section className="panel" data-testid="delivery-address">
            <h2>Delivery Address</h2>

            <label>
              Saved Address
              <select
                data-testid="address-selector"
                value={newAddress ? "new" : addressId}
                onChange={(event) => {
                  if (event.target.value === "new") {
                    setNewAddress(true);
                    setAddressId("new");
                    setAddress({
                      fullName: "",
                      street: "",
                      city: "",
                      postalCode: "",
                      country: "",
                    });
                    setAddressMessage("");
                  } else {
                    selectAddress(event.target.value);
                  }
                }}
              >
                {ADDRESSES.map((item) => (
                  <option
                    key={item.id}
                    value={item.id}
                    data-testid={`saved-address-${item.id}`}
                  >
                    {item.id === "home" ? "Home" : "Office"} — {item.street},{" "}
                    {item.city}
                  </option>
                ))}
                <option value="new">+ Add New Address</option>
              </select>
            </label>

            <div className="address-grid">
              <label>
                Full Name
                <input
                  data-testid="address-full-name"
                  value={address.fullName}
                  onChange={(e) => updateAddress("fullName", e.target.value)}
                  placeholder="Full name"
                />
              </label>

              <label>
                Street
                <input
                  data-testid="address-street"
                  value={address.street}
                  onChange={(e) => updateAddress("street", e.target.value)}
                  placeholder="Street address"
                />
              </label>

              <label>
                City
                <input
                  data-testid="address-city"
                  value={address.city}
                  onChange={(e) => updateAddress("city", e.target.value)}
                  placeholder="City"
                />
              </label>

              <label>
                Postal Code
                <input
                  data-testid="address-postal-code"
                  value={address.postalCode}
                  onChange={(e) => updateAddress("postalCode", e.target.value)}
                  placeholder="Postal code"
                />
              </label>

              <label>
                Country
                <input
                  data-testid="address-country"
                  value={address.country}
                  onChange={(e) => updateAddress("country", e.target.value)}
                  placeholder="Country"
                />
              </label>
            </div>

            <p
              className={addressValid ? "success-text" : "error-text"}
              data-testid="address-validation-message"
            >
              {addressMessage ||
                (addressValid
                  ? "Address is valid."
                  : "Please complete all required address fields.")}
            </p>
          </section>

          <section className="panel" data-testid="delivery-scheduling">
            <h2>
              {selectedMethod.id === "pickup"
                ? "Pickup Scheduling"
                : "Delivery Scheduling"}
            </h2>

            {selectedMethod.id === "pickup" ? (
              <label>
                Pickup Time Slot
                <select
                  data-testid="pickup-time-slot"
                  value={pickupSlot}
                  onChange={(e) => {
                    setPickupSlot(e.target.value);
                    setSchedulingError("");
                    setCheckoutMessage("");
                  }}
                >
                  <option value="">Select pickup time</option>
                  {PICKUP_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <>
                <label>
                  Delivery Date
                  <select
                    data-testid="delivery-date"
                    value={deliveryDate}
                    onChange={(e) => {
                      setDeliveryDate(e.target.value);
                      setDeliverySlot("");
                      setSchedulingError("");
                      setCheckoutMessage("");
                    }}
                  >
                    <option value="">Select delivery date</option>
                    {availableDates.map((date) => (
                      <option key={date} value={date}>
                        {formatDate(date)}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Delivery Time Slot
                  <select
                    data-testid="delivery-time-slot"
                    value={deliverySlot}
                    onChange={(e) => {
                      setDeliverySlot(e.target.value);
                      setSchedulingError("");
                      setCheckoutMessage("");
                    }}
                    disabled={!deliveryDate}
                  >
                    <option value="">Select time slot</option>
                    {DELIVERY_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}

            <p className="error-text" data-testid="scheduling-error">
              {schedulingError}
            </p>
          </section>

          <section className="panel" data-testid="promo-code-section">
            <h2>Promo Code</h2>

            <div className="promo-row">
              <input
                data-testid="promo-code-input"
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value)}
                placeholder="Enter promo code"
                disabled={Boolean(appliedPromo)}
              />

              {!appliedPromo ? (
                <button
                  data-testid="apply-promo-code"
                  className="secondary-button"
                  onClick={applyPromo}
                >
                  Apply Code
                </button>
              ) : (
                <button
                  data-testid="remove-promo-code"
                  className="secondary-button"
                  onClick={removePromo}
                >
                  Remove Code
                </button>
              )}
            </div>

            <p data-testid="promo-code-message">{promoMessage}</p>

            {appliedPromo && (
              <p data-testid="applied-discount">
                Applied Discount: {formatCurrency(discountAmount)}
              </p>
            )}
          </section>
        </div>

        <aside className="panel order-panel" data-testid="order-summary">
          <h2>Order Summary</h2>

          <div className="summary-row">
            <span>Order Subtotal</span>
            <strong data-testid="order-subtotal">
              {formatCurrency(ORDER_SUBTOTAL)}
            </strong>
          </div>

          <div className="summary-row">
            <span>Shipping Cost</span>
            <strong data-testid="shipping-cost">
              {formatCurrency(shippingCost)}
            </strong>
          </div>

          <div className="summary-row">
            <span>Discount Amount</span>
            <strong data-testid="discount-amount">
              -{formatCurrency(discountAmount)}
            </strong>
          </div>

          <div className="summary-row">
            <span>Tax Amount (8%)</span>
            <strong data-testid="tax-amount">
              {formatCurrency(taxAmount)}
            </strong>
          </div>

          <div className="summary-row total-row">
            <span>Order Total</span>
            <strong data-testid="order-total">
              {formatCurrency(orderTotal)}
            </strong>
          </div>

          <p className="tax-note">
            Tax calculated on discounted subtotal plus shipping.
          </p>

          <button
            data-testid="checkout-button"
            className="primary-button"
            disabled={!checkoutValid}
            onClick={handleCheckout}
          >
            Complete Checkout
          </button>

          <p className="error-text" data-testid="checkout-validation-message">
            {checkoutMessage ||
              (!addressValid
                ? "Enter a valid address to continue."
                : !eligible
                  ? "Choose an eligible shipping method."
                  : !scheduleValid
                    ? "Select your delivery or pickup schedule."
                    : "Ready to checkout.")}
          </p>
        </aside>
      </div>
    </main>
  );
}
