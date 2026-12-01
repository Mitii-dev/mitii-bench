import React, { useMemo, useState } from "react";

const initialOrders = [
  {
    id: "ORD-2048",
    date: "Nov 28, 2026",
    status: "Processing",
    total: 145,
    deliverySlot: "Dec 3, 9:00 AM – 12:00 PM",
    eligibleForCancellation: true,
    items: [
      { name: "Wireless Mouse", quantity: 1, unitPrice: 45 },
      { name: "Laptop Stand", quantity: 1, unitPrice: 100 },
    ],
    timeline: [
      { label: "Order placed", date: "Nov 28", state: "completed" },
      { label: "Confirmed", date: "Nov 28", state: "completed" },
      { label: "Processing", date: "Nov 29", state: "current" },
      { label: "Shipped", date: "Pending", state: "upcoming" },
      { label: "Delivered", date: "Pending", state: "upcoming" },
    ],
  },
  {
    id: "ORD-2047",
    date: "Nov 20, 2026",
    status: "Delivered",
    total: 110,
    deliverySlot: "Nov 25, 10:00 AM – 1:00 PM",
    eligibleForCancellation: false,
    returnEligible: true,
    items: [
      { name: "Wireless Keyboard", quantity: 1, unitPrice: 80 },
      { name: "Ceramic Mug", quantity: 2, unitPrice: 15 },
    ],
    timeline: [
      { label: "Order placed", date: "Nov 20", state: "completed" },
      { label: "Confirmed", date: "Nov 20", state: "completed" },
      { label: "Processing", date: "Nov 21", state: "completed" },
      { label: "Shipped", date: "Nov 23", state: "completed" },
      { label: "Delivered", date: "Nov 25", state: "completed" },
    ],
  },
  {
    id: "ORD-2049",
    date: "Nov 30, 2026",
    status: "Confirmed",
    total: 120,
    deliverySlot: "Dec 5, 1:00 PM – 4:00 PM",
    eligibleForCancellation: false,
    inventoryChange: true,
    items: [
      { name: "Desk Lamp", quantity: 2, unitPrice: 60, availableQuantity: 1 },
    ],
    timeline: [
      { label: "Order placed", date: "Nov 30", state: "completed" },
      { label: "Confirmed", date: "Nov 30", state: "current" },
      { label: "Processing", date: "Pending", state: "upcoming" },
      { label: "Shipped", date: "Pending", state: "upcoming" },
      { label: "Delivered", date: "Pending", state: "upcoming" },
    ],
  },
];

const slots = [
  "Dec 3, 9:00 AM – 12:00 PM",
  "Dec 3, 1:00 PM – 4:00 PM",
  "Dec 4, 9:00 AM – 12:00 PM",
  "Dec 4, 1:00 PM – 4:00 PM",
];

const money = (value) => `$${value.toFixed(2)}`;

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f4f6fa",
    color: "#172033",
    padding: "32px 18px",
    fontFamily: "Inter, Arial, sans-serif",
  },
  container: { maxWidth: 1120, margin: "0 auto" },
  header: { marginBottom: 24 },
  eyebrow: {
    color: "#64748b",
    fontSize: 12,
    fontWeight: 700,
    letterSpacing: 1.4,
    textTransform: "uppercase",
  },
  heading: { fontSize: 30, margin: "7px 0", letterSpacing: -0.8 },
  subtitle: { color: "#64748b", margin: 0, fontSize: 14 },
  layout: {
    display: "grid",
    gridTemplateColumns: "minmax(245px, 0.8fr) minmax(0, 2fr)",
    gap: 20,
    alignItems: "start",
  },
  panel: {
    background: "#fff",
    border: "1px solid #e5eaf1",
    borderRadius: 14,
    padding: 20,
    boxShadow: "0 4px 18px rgba(20, 35, 60, 0.04)",
  },
  sectionTitle: { fontSize: 16, margin: "0 0 15px", fontWeight: 700 },
  orderButton: {
    width: "100%",
    textAlign: "left",
    border: "1px solid #e5eaf1",
    borderRadius: 10,
    background: "#fff",
    padding: 13,
    marginBottom: 10,
    cursor: "pointer",
    color: "#172033",
  },
  selectedOrder: {
    border: "1px solid #647ee8",
    background: "#f4f6ff",
  },
  muted: { color: "#64748b", fontSize: 13 },
  status: {
    display: "inline-block",
    background: "#eef2ff",
    color: "#4358a8",
    borderRadius: 20,
    padding: "4px 9px",
    fontSize: 11,
    fontWeight: 700,
  },
  row: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    flexWrap: "wrap",
  },
  divider: { border: 0, borderTop: "1px solid #edf0f5", margin: "18px 0" },
  button: {
    border: 0,
    borderRadius: 8,
    padding: "10px 14px",
    background: "#4f63c8",
    color: "#fff",
    fontWeight: 700,
    cursor: "pointer",
    fontSize: 13,
  },
  secondaryButton: {
    border: "1px solid #d8deea",
    borderRadius: 8,
    padding: "9px 13px",
    background: "#fff",
    color: "#334155",
    fontWeight: 700,
    cursor: "pointer",
    fontSize: 13,
  },
  dangerButton: {
    border: 0,
    borderRadius: 8,
    padding: "10px 14px",
    background: "#b93838",
    color: "#fff",
    fontWeight: 700,
    cursor: "pointer",
    fontSize: 13,
  },
  disabledButton: {
    opacity: 0.45,
    cursor: "not-allowed",
  },
  field: {
    display: "grid",
    gap: 6,
    marginTop: 12,
    maxWidth: 420,
  },
  label: { fontSize: 13, fontWeight: 700, color: "#334155" },
  input: {
    width: "100%",
    boxSizing: "border-box",
    border: "1px solid #cfd6e2",
    borderRadius: 8,
    padding: "10px 11px",
    background: "#fff",
    color: "#172033",
    fontSize: 14,
  },
  timeline: {
    display: "grid",
    gridTemplateColumns: "repeat(5, minmax(0, 1fr))",
    gap: 8,
  },
  timelineStep: {
    borderTop: "3px solid #dce2eb",
    paddingTop: 9,
    minWidth: 0,
  },
  completedStep: { borderTopColor: "#24966a" },
  currentStep: { borderTopColor: "#4f63c8" },
  alert: {
    border: "1px solid #f1d59b",
    background: "#fff9e9",
    borderRadius: 10,
    padding: 14,
    marginTop: 16,
  },
  success: {
    border: "1px solid #b8e1cc",
    background: "#effaf4",
    color: "#17633e",
    borderRadius: 9,
    padding: 11,
    marginTop: 12,
    fontSize: 13,
  },
  error: {
    color: "#b42318",
    fontSize: 13,
    marginTop: 8,
  },
  itemRow: {
    display: "flex",
    justifyContent: "space-between",
    gap: 12,
    padding: "10px 0",
    borderBottom: "1px solid #edf0f5",
    fontSize: 14,
  },
  dialogBackdrop: {
    position: "fixed",
    inset: 0,
    background: "rgba(15, 23, 42, 0.48)",
    display: "grid",
    placeItems: "center",
    padding: 18,
    zIndex: 10,
  },
  dialog: {
    background: "#fff",
    borderRadius: 14,
    padding: 22,
    width: "min(420px, 100%)",
    boxSizing: "border-box",
    boxShadow: "0 20px 60px rgba(0,0,0,.2)",
  },
};

function App() {
  const [orders, setOrders] = useState(initialOrders);
  const [selectedOrderId, setSelectedOrderId] = useState("ORD-2048");
  const [selectedSlot, setSelectedSlot] = useState("");
  const [savedMessage, setSavedMessage] = useState("");
  const [showCancellation, setShowCancellation] = useState(false);
  const [returnQuantity, setReturnQuantity] = useState("1");
  const [returnReason, setReturnReason] = useState("");
  const [returnMessage, setReturnMessage] = useState("");
  const [returnError, setReturnError] = useState("");
  const [inventoryMessage, setInventoryMessage] = useState("");

  const selectedOrder = orders.find((order) => order.id === selectedOrderId);

  const updateOrder = (orderId, updater) => {
    setOrders((current) =>
      current.map((order) => (order.id === orderId ? updater(order) : order)),
    );
  };

  const orderTotal = useMemo(
    () =>
      selectedOrder.items.reduce(
        (sum, item) => sum + item.quantity * item.unitPrice,
        0,
      ),
    [selectedOrder],
  );

  const chooseOrder = (orderId) => {
    setSelectedOrderId(orderId);
    setSelectedSlot("");
    setSavedMessage("");
    setReturnMessage("");
    setReturnError("");
    setInventoryMessage("");
    setReturnQuantity("1");
    setReturnReason("");
  };

  const saveDeliverySlot = () => {
    if (!selectedSlot) return;
    updateOrder(selectedOrder.id, (order) => ({
      ...order,
      deliverySlot: selectedSlot,
    }));
    setSavedMessage("Delivery slot updated successfully.");
  };

  const confirmCancellation = () => {
    updateOrder(selectedOrder.id, (order) => ({
      ...order,
      status: "Cancelled",
      eligibleForCancellation: false,
      timeline: [
        ...order.timeline.map((step) =>
          step.state === "current" ? { ...step, state: "completed" } : step,
        ),
        { label: "Cancelled", date: "Updated", state: "current" },
      ],
    }));
    setShowCancellation(false);
    setSavedMessage("Your order has been cancelled.");
  };

  const returnItem = selectedOrder.items.find(
    (item) => item.name === "Ceramic Mug",
  );
  const parsedReturnQuantity = Number(returnQuantity);
  const validReturn =
    Number.isInteger(parsedReturnQuantity) &&
    parsedReturnQuantity > 0 &&
    returnItem &&
    parsedReturnQuantity <= returnItem.quantity &&
    returnReason.trim().length > 0;
  const refundAmount =
    returnItem && Number.isInteger(parsedReturnQuantity)
      ? Math.max(0, parsedReturnQuantity) * returnItem.unitPrice
      : 0;

  const submitReturn = () => {
    if (!returnItem || !validReturn) {
      setReturnError("Enter a valid return quantity and select a reason.");
      return;
    }
    setReturnError("");
    setReturnMessage(
      `Return requested for ${parsedReturnQuantity} Ceramic Mug${parsedReturnQuantity > 1 ? "s" : ""}. Estimated refund: ${money(refundAmount)}.`,
    );
  };

  const acceptAvailableQuantity = () => {
    updateOrder("ORD-2049", (order) => ({
      ...order,
      items: order.items.map((item) => ({
        ...item,
        quantity: item.availableQuantity,
      })),
      inventoryChange: false,
      total: order.items.reduce(
        (sum, item) => sum + item.availableQuantity * item.unitPrice,
        0,
      ),
    }));
    setInventoryMessage(
      "Updated quantity accepted. Your order now reflects available stock.",
    );
  };

  const removeUnavailableItem = () => {
    updateOrder("ORD-2049", (order) => ({
      ...order,
      items: order.items.map((item) => ({ ...item, quantity: 0 })),
      inventoryChange: false,
      total: 0,
    }));
    setInventoryMessage(
      "The unavailable item has been removed from your order.",
    );
  };

  return (
    <main style={styles.page} data-testid="orders-dashboard">
      <div style={styles.container}>
        <header style={styles.header}>
          <div style={styles.eyebrow}>Customer account</div>
          <h1 style={styles.heading}>Orders & Returns</h1>
          <p style={styles.subtitle}>
            Track deliveries, manage orders, and review return requests.
          </p>
        </header>

        <div style={styles.layout}>
          <aside style={styles.panel} data-testid="order-list">
            <h2 style={styles.sectionTitle}>Your orders</h2>
            {orders.map((order) => (
              <button
                type="button"
                key={order.id}
                onClick={() => chooseOrder(order.id)}
                style={{
                  ...styles.orderButton,
                  ...(selectedOrderId === order.id ? styles.selectedOrder : {}),
                }}
                aria-pressed={selectedOrderId === order.id}
              >
                <div style={styles.row}>
                  <strong>{order.id}</strong>
                  <span style={styles.status}>{order.status}</span>
                </div>
                <div style={{ ...styles.muted, marginTop: 8 }}>
                  {order.date}
                </div>
                <div style={{ ...styles.row, marginTop: 9 }}>
                  <span style={styles.muted}>Order total</span>
                  <strong>{money(order.total)}</strong>
                </div>
              </button>
            ))}
          </aside>

          <section style={styles.panel} data-testid="order-details">
            <div style={styles.row}>
              <div>
                <div style={styles.eyebrow}>Order details</div>
                <h2 style={{ fontSize: 22, margin: "5px 0" }}>
                  {selectedOrder.id}
                </h2>
                <span style={styles.status}>{selectedOrder.status}</span>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={styles.muted}>Order total</div>
                <strong style={{ fontSize: 20 }}>{money(orderTotal)}</strong>
              </div>
            </div>

            <hr style={styles.divider} />

            <h3 style={styles.sectionTitle}>Items in this order</h3>
            {selectedOrder.items.map((item) => (
              <div style={styles.itemRow} key={item.name}>
                <div>
                  <strong>{item.name}</strong>
                  <div style={styles.muted}>Quantity: {item.quantity}</div>
                </div>
                <strong>{money(item.quantity * item.unitPrice)}</strong>
              </div>
            ))}

            <hr style={styles.divider} />

            <h3 style={styles.sectionTitle}>Order tracking</h3>
            <div data-testid="order-timeline" style={styles.timeline}>
              {selectedOrder.timeline.map((step) => (
                <div
                  key={step.label}
                  style={{
                    ...styles.timelineStep,
                    ...(step.state === "completed" ? styles.completedStep : {}),
                    ...(step.state === "current" ? styles.currentStep : {}),
                  }}
                >
                  <strong style={{ fontSize: 12 }}>{step.label}</strong>
                  <div style={styles.muted}>{step.date}</div>
                  <div style={{ ...styles.muted, marginTop: 4 }}>
                    {step.state === "current"
                      ? "Current"
                      : step.state === "completed"
                        ? "Complete"
                        : "Upcoming"}
                  </div>
                </div>
              ))}
            </div>

            {selectedOrder.status !== "Delivered" &&
              selectedOrder.status !== "Cancelled" && (
                <>
                  <hr style={styles.divider} />
                  <h3 style={styles.sectionTitle}>Delivery slot</h3>
                  <div style={styles.muted}>
                    Current slot: {selectedOrder.deliverySlot}
                  </div>
                  <div style={styles.field}>
                    <label htmlFor="delivery-slot" style={styles.label}>
                      Choose an available delivery slot
                    </label>
                    <select
                      id="delivery-slot"
                      data-testid="delivery-slot"
                      value={selectedSlot}
                      onChange={(event) => {
                        setSelectedSlot(event.target.value);
                        setSavedMessage("");
                      }}
                      style={styles.input}
                    >
                      <option value="">Select a delivery slot</option>
                      {slots.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      data-testid="update-delivery-slot"
                      style={{
                        ...styles.button,
                        ...(!selectedSlot ? styles.disabledButton : {}),
                        alignSelf: "start",
                      }}
                      disabled={!selectedSlot}
                      onClick={saveDeliverySlot}
                    >
                      Update delivery slot
                    </button>
                  </div>
                </>
              )}

            {selectedOrder.eligibleForCancellation && (
              <>
                <hr style={styles.divider} />
                <div style={styles.row}>
                  <div>
                    <h3 style={{ ...styles.sectionTitle, marginBottom: 4 }}>
                      Cancel this order
                    </h3>
                    <div style={styles.muted}>
                      Cancellation is available while the order is processing.
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid="cancel-order"
                    style={styles.dangerButton}
                    onClick={() => setShowCancellation(true)}
                  >
                    Cancel order
                  </button>
                </div>
              </>
            )}

            {selectedOrder.returnEligible && (
              <>
                <hr style={styles.divider} />
                <section data-testid="return-section">
                  <h3 style={styles.sectionTitle}>Return an item</h3>
                  <div style={styles.muted}>
                    Select the quantity of Ceramic Mugs you want to return.
                  </div>
                  <div style={styles.field}>
                    <label htmlFor="return-quantity" style={styles.label}>
                      Return quantity for Ceramic Mug
                    </label>
                    <input
                      id="return-quantity"
                      data-testid="return-quantity"
                      type="number"
                      min="1"
                      max={returnItem?.quantity ?? 1}
                      value={returnQuantity}
                      onChange={(event) => {
                        setReturnQuantity(event.target.value);
                        setReturnError("");
                        setReturnMessage("");
                      }}
                      style={styles.input}
                    />
                  </div>
                  <div style={styles.field}>
                    <label htmlFor="return-reason" style={styles.label}>
                      Reason for return
                    </label>
                    <select
                      id="return-reason"
                      data-testid="return-reason"
                      value={returnReason}
                      onChange={(event) => {
                        setReturnReason(event.target.value);
                        setReturnError("");
                        setReturnMessage("");
                      }}
                      style={styles.input}
                    >
                      <option value="">Select a reason</option>
                      <option value="Damaged">Item arrived damaged</option>
                      <option value="Not as described">Not as described</option>
                      <option value="No longer needed">No longer needed</option>
                    </select>
                  </div>
                  <div
                    data-testid="return-refund-preview"
                    style={{
                      ...styles.alert,
                      borderColor: "#cdd8f6",
                      background: "#f5f7ff",
                      marginTop: 14,
                    }}
                  >
                    <div style={styles.row}>
                      <strong>Estimated refund</strong>
                      <strong>{money(refundAmount)}</strong>
                    </div>
                    <div style={styles.muted}>
                      {parsedReturnQuantity || 0} of {returnItem?.quantity ?? 0}{" "}
                      Ceramic Mug(s) × {money(returnItem?.unitPrice ?? 0)}
                    </div>
                  </div>
                  {returnError && (
                    <div role="alert" style={styles.error}>
                      {returnError}
                    </div>
                  )}
                  <button
                    type="button"
                    data-testid="submit-return"
                    style={{ ...styles.button, marginTop: 12 }}
                    onClick={submitReturn}
                  >
                    Submit return
                  </button>
                  {returnMessage && (
                    <div role="status" style={styles.success}>
                      {returnMessage}
                    </div>
                  )}
                </section>
              </>
            )}

            {selectedOrder.inventoryChange && (
              <>
                <hr style={styles.divider} />
                <section data-testid="inventory-change" style={styles.alert}>
                  <strong>Inventory availability changed</strong>
                  <p style={{ fontSize: 13, lineHeight: 1.5 }}>
                    Only 1 Desk Lamp is currently available, but your order
                    contains 2. Choose whether to accept the available quantity
                    or remove the item from this order.
                  </p>
                  <div style={styles.row}>
                    <button
                      type="button"
                      data-testid="accept-available-quantity"
                      style={styles.button}
                      onClick={acceptAvailableQuantity}
                    >
                      Accept available quantity
                    </button>
                    <button
                      type="button"
                      data-testid="remove-unavailable-item"
                      style={styles.secondaryButton}
                      onClick={removeUnavailableItem}
                    >
                      Remove unavailable item
                    </button>
                  </div>
                </section>
              </>
            )}

            {savedMessage && (
              <div role="status" style={styles.success}>
                {savedMessage}
              </div>
            )}
            {inventoryMessage && (
              <div role="status" style={styles.success}>
                {inventoryMessage}
              </div>
            )}
          </section>
        </div>
      </div>

      {showCancellation && (
        <div style={styles.dialogBackdrop}>
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-title"
            data-testid="cancellation-dialog"
            style={styles.dialog}
          >
            <h2 id="cancel-title" style={{ marginTop: 0 }}>
              Cancel order {selectedOrder.id}?
            </h2>
            <p style={{ color: "#64748b", fontSize: 14, lineHeight: 1.6 }}>
              This action will cancel the order. You cannot undo the
              cancellation from this screen.
            </p>
            <div style={{ ...styles.row, justifyContent: "flex-end" }}>
              <button
                type="button"
                style={styles.secondaryButton}
                onClick={() => setShowCancellation(false)}
              >
                Keep order
              </button>
              <button
                type="button"
                data-testid="confirm-cancellation"
                style={styles.dangerButton}
                onClick={confirmCancellation}
              >
                Confirm cancellation
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

export { App };
