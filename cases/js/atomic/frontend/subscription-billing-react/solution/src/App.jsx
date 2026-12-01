import React, { useEffect, useRef, useState } from "react";

const PLANS = [
  {
    id: "starter",
    name: "Starter",
    price: 12,
    maxSeats: 3,
    description: "For small teams",
  },
  {
    id: "pro",
    name: "Pro",
    price: 24,
    maxSeats: 10,
    description: "For growing teams",
  },
  {
    id: "business",
    name: "Business",
    price: 39,
    maxSeats: 25,
    description: "For larger organizations",
  },
];

const INITIAL_METHODS = [
  { id: "visa", label: "Visa", last4: "4242" },
  { id: "mastercard", label: "Mastercard", last4: "0002" },
];

const INITIAL_INVOICES = [
  {
    id: "INV-2026-001",
    date: "2026-11-01",
    description: "Previous monthly subscription",
    amount: 120,
    status: "Paid",
  },
  {
    id: "INV-2026-002",
    date: "2026-12-01",
    description: "Current monthly renewal",
    amount: 120,
    status: "Due",
  },
];

const CYCLE_DAYS = 30;
const REMAINING_DAYS = 15;
const RENEWAL_DATE = "December 31, 2026";

const styles = {
  page: {
    minHeight: "100vh",
    padding: "32px 18px 60px",
    background: "#f4f6fa",
    color: "#202b3c",
    fontFamily: "Inter, Arial, sans-serif",
  },
  container: { maxWidth: 1050, margin: "0 auto" },
  eyebrow: {
    color: "#4263c7",
    fontSize: 12,
    fontWeight: 700,
    letterSpacing: 1.2,
    textTransform: "uppercase",
  },
  heading: { fontSize: 30, margin: "8px 0", letterSpacing: -0.7 },
  muted: { color: "#788397", fontSize: 13, lineHeight: 1.6 },
  grid: {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1.4fr) minmax(280px, .8fr)",
    gap: 18,
    alignItems: "start",
  },
  panel: {
    background: "#fff",
    border: "1px solid #e4e8ef",
    borderRadius: 13,
    padding: 21,
    marginBottom: 17,
  },
  title: { fontSize: 17, margin: "0 0 7px" },
  button: {
    padding: "10px 13px",
    borderRadius: 8,
    border: "1px solid #d9dfeb",
    background: "#fff",
    color: "#26344d",
    fontSize: 13,
    fontWeight: 650,
    cursor: "pointer",
  },
  primary: {
    padding: "11px 15px",
    borderRadius: 8,
    border: 0,
    background: "#3159c9",
    color: "#fff",
    fontSize: 13,
    fontWeight: 700,
    cursor: "pointer",
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "10px 11px",
    borderRadius: 8,
    border: "1px solid #d9dfeb",
    background: "#fff",
    color: "#202b3c",
    fontSize: 14,
  },
  label: {
    display: "block",
    fontSize: 12,
    fontWeight: 700,
    color: "#536078",
    marginBottom: 7,
  },
  row: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    padding: "12px 0",
    borderBottom: "1px solid #edf0f4",
  },
  badge: {
    display: "inline-block",
    borderRadius: 20,
    padding: "5px 9px",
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
    padding: 10,
    fontSize: 13,
    marginTop: 10,
  },
  option: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: 13,
    border: "1px solid #e2e7ef",
    borderRadius: 9,
    marginTop: 9,
  },
  divider: { border: 0, borderTop: "1px solid #e9edf3", margin: "15px 0" },
  backdrop: {
    position: "fixed",
    inset: 0,
    zIndex: 10,
    background: "rgba(17, 27, 45, .55)",
    display: "grid",
    placeItems: "center",
    padding: 18,
  },
  modal: {
    width: "100%",
    maxWidth: 410,
    boxSizing: "border-box",
    padding: 24,
    borderRadius: 14,
    background: "#fff",
    boxShadow: "0 20px 70px rgba(0,0,0,.2)",
  },
};

function money(value) {
  return `$${Number(value).toFixed(2)}`;
}

function Panel({ title, description, children, testId }) {
  return (
    <section style={styles.panel} data-testid={testId}>
      <h2 style={styles.title}>{title}</h2>
      {description && (
        <p style={{ ...styles.muted, margin: "0 0 12px" }}>{description}</p>
      )}
      {children}
    </section>
  );
}

export function App() {
  const [currentPlanId, setCurrentPlanId] = useState("pro");
  const [seats, setSeats] = useState(5);
  const [draftPlanId, setDraftPlanId] = useState("pro");
  const [draftSeats, setDraftSeats] = useState(5);
  const [preview, setPreview] = useState(null);
  const [planError, setPlanError] = useState("");
  const [creditNextRenewal, setCreditNextRenewal] = useState(0);

  const [methods, setMethods] = useState(INITIAL_METHODS);
  const [selectedMethodId, setSelectedMethodId] = useState("visa");
  const [showAddMethod, setShowAddMethod] = useState(false);
  const [newMethodLabel, setNewMethodLabel] = useState("Card");
  const [newMethodLast4, setNewMethodLast4] = useState("");
  const [methodError, setMethodError] = useState("");

  const [invoices, setInvoices] = useState(INITIAL_INVOICES);
  const [paymentStatus, setPaymentStatus] = useState("idle");
  const [paymentMessage, setPaymentMessage] = useState("");
  const [selectedInvoiceId, setSelectedInvoiceId] = useState(null);
  const [paymentAttempt, setPaymentAttempt] = useState(0);

  const [subscriptionStatus, setSubscriptionStatus] = useState("Active");
  const [showCancelDialog, setShowCancelDialog] = useState(false);

  const invoiceSequence = useRef(3);
  const methodSequence = useRef(1);

  const currentPlan = PLANS.find((plan) => plan.id === currentPlanId);
  const draftPlan = PLANS.find((plan) => plan.id === draftPlanId);
  const selectedMethod = methods.find(
    (method) => method.id === selectedMethodId,
  );
  const selectedInvoice = invoices.find(
    (invoice) => invoice.id === selectedInvoiceId,
  );

  const recurringTotal = currentPlan.price * seats;
  const nextRenewalTotal = Math.max(0, recurringTotal - creditNextRenewal);
  const isProcessing = paymentStatus === "processing";

  function calculateProration(planId, seatCount) {
    const targetPlan = PLANS.find((plan) => plan.id === planId);
    const difference = (targetPlan.price - currentPlan.price) * seatCount;
    return Math.round(((difference * REMAINING_DAYS) / CYCLE_DAYS) * 100) / 100;
  }

  function createPreview() {
    setPlanError("");
    setPreview(null);

    if (!Number.isInteger(draftSeats) || draftSeats < 1) {
      setPlanError("Allocate at least one seat.");
      return;
    }

    if (draftSeats > draftPlan.maxSeats) {
      setPlanError(
        `${draftPlan.name} supports a maximum of ${draftPlan.maxSeats} seats.`,
      );
      return;
    }

    const amount = calculateProration(draftPlanId, draftSeats);

    setPreview({
      planId: draftPlanId,
      planName: draftPlan.name,
      seats: draftSeats,
      amount,
      currentTotal: recurringTotal,
      newTotal: draftPlan.price * draftSeats,
    });
  }

  function applyPlanChange() {
    if (!preview || isProcessing) return;

    setCurrentPlanId(preview.planId);
    setSeats(preview.seats);
    setDraftPlanId(preview.planId);
    setDraftSeats(preview.seats);

    if (preview.amount < 0) {
      setCreditNextRenewal((current) => current + Math.abs(preview.amount));
    } else if (preview.amount > 0) {
      const invoiceNumber = String(invoiceSequence.current++).padStart(3, "0");

      setInvoices((current) => [
        {
          id: `INV-2026-${invoiceNumber}`,
          date: "2026-12-01",
          description: `Proration charge — ${preview.planName}`,
          amount: preview.amount,
          status: "Due",
        },
        ...current,
      ]);
    }

    setPreview(null);
    setPlanError("");
  }

  function addPaymentMethod(event) {
    event.preventDefault();

    if (!/^\d{4}$/.test(newMethodLast4)) {
      setMethodError("Enter exactly four numeric digits.");
      return;
    }

    const id = `card-${methodSequence.current++}`;
    const method = {
      id,
      label: newMethodLabel.trim() || "Card",
      last4: newMethodLast4,
    };

    setMethods((current) => [...current, method]);
    setSelectedMethodId(id);
    setNewMethodLast4("");
    setMethodError("");
    setShowAddMethod(false);
  }

  function removePaymentMethod(id) {
    if (methods.length <= 1 || isProcessing) return;

    const remaining = methods.filter((method) => method.id !== id);
    setMethods(remaining);

    if (selectedMethodId === id) {
      setSelectedMethodId(remaining[0].id);
    }
  }

  function payInvoice(invoiceId) {
    if (isProcessing || !selectedMethod) return;

    const invoice = invoices.find((item) => item.id === invoiceId);
    if (!invoice || !["Due", "Payment failed"].includes(invoice.status)) return;

    setSelectedInvoiceId(invoiceId);
    setPaymentAttempt(1);
    setPaymentStatus("processing");
    setPaymentMessage("Your payment is being processed.");

    setInvoices((current) =>
      current.map((item) =>
        item.id === invoiceId ? { ...item, status: "Processing" } : item,
      ),
    );
  }

  function retryPayment() {
    if (paymentStatus !== "failed" || !selectedInvoiceId || isProcessing)
      return;

    setPaymentAttempt((attempt) => attempt + 1);
    setPaymentStatus("processing");
    setPaymentMessage("Retrying your payment.");

    setInvoices((current) =>
      current.map((item) =>
        item.id === selectedInvoiceId
          ? { ...item, status: "Processing" }
          : item,
      ),
    );
  }

  useEffect(() => {
    if (paymentStatus !== "processing" || !selectedInvoice) return undefined;

    const shouldFail = selectedMethod?.last4 === "0002" && paymentAttempt === 1;

    const timer = setTimeout(() => {
      if (shouldFail) {
        setPaymentStatus("failed");
        setPaymentMessage(
          "Payment failed. Your invoice is still outstanding. Select another method or retry.",
        );
        setInvoices((current) =>
          current.map((item) =>
            item.id === selectedInvoiceId
              ? { ...item, status: "Payment failed" }
              : item,
          ),
        );
        return;
      }

      setPaymentStatus("succeeded");
      setPaymentMessage("Payment completed successfully.");
      setInvoices((current) =>
        current.map((item) =>
          item.id === selectedInvoiceId ? { ...item, status: "Paid" } : item,
        ),
      );
    }, 800);

    return () => clearTimeout(timer);
  }, [
    paymentStatus,
    paymentAttempt,
    selectedInvoice,
    selectedInvoiceId,
    selectedMethod,
  ]);

  function confirmCancellation() {
    setSubscriptionStatus("Cancellation scheduled");
    setShowCancelDialog(false);
  }

  function undoCancellation() {
    setSubscriptionStatus("Active");
  }

  return (
    <main style={styles.page} data-testid="subscription-dashboard">
      <div style={styles.container}>
        <header style={{ marginBottom: 25 }}>
          <div style={styles.eyebrow}>Account / Billing</div>
          <h1 style={styles.heading}>Subscription & Billing</h1>
          <p style={styles.muted}>
            Manage your plan, team seats, payments, and invoices.
          </p>
        </header>

        <div style={styles.grid}>
          <div>
            <Panel
              title="Current subscription"
              description="Your active subscription details."
            >
              <div data-testid="current-plan">
                <div style={styles.row}>
                  <div>
                    <strong style={{ fontSize: 20 }}>{currentPlan.name}</strong>
                    <p style={{ ...styles.muted, margin: "4px 0" }}>
                      {money(currentPlan.price)} per seat / month
                    </p>
                  </div>
                  <span
                    style={{
                      ...styles.badge,
                      color:
                        subscriptionStatus === "Active" ? "#137447" : "#a15c00",
                    }}
                  >
                    {subscriptionStatus}
                  </span>
                </div>
                <div style={styles.row}>
                  <span style={styles.muted}>Allocated seats</span>
                  <strong>{seats}</strong>
                </div>
                <div style={styles.row}>
                  <span style={styles.muted}>Monthly recurring total</span>
                  <strong>{money(recurringTotal)}</strong>
                </div>
                <div style={{ ...styles.row, borderBottom: 0 }}>
                  <span style={styles.muted}>Next renewal</span>
                  <strong>{RENEWAL_DATE}</strong>
                </div>
              </div>
            </Panel>

            <Panel
              title="Change your plan"
              description="Choose a plan and seat count to preview the billing impact."
            >
              <div data-testid="plan-selection">
                {PLANS.map((plan) => (
                  <label
                    key={plan.id}
                    style={{
                      ...styles.option,
                      borderColor:
                        draftPlanId === plan.id ? "#3159c9" : "#e2e7ef",
                    }}
                  >
                    <input
                      type="radio"
                      name="subscription-plan"
                      value={plan.id}
                      checked={draftPlanId === plan.id}
                      onChange={() => {
                        setDraftPlanId(plan.id);
                        setPreview(null);
                        setPlanError("");
                      }}
                      disabled={isProcessing}
                    />
                    <span style={{ flex: 1 }}>
                      <strong style={{ fontSize: 14 }}>{plan.name}</strong>
                      <span style={{ ...styles.muted, display: "block" }}>
                        {plan.description} · Up to {plan.maxSeats} seats
                      </span>
                    </span>
                    <strong>{money(plan.price)} / seat</strong>
                  </label>
                ))}
              </div>

              <div style={{ marginTop: 17 }} data-testid="seat-allocation">
                <label style={styles.label} htmlFor="seat-count">
                  Allocated seats
                </label>
                <input
                  id="seat-count"
                  aria-label="Allocated seats"
                  type="number"
                  min="1"
                  max={draftPlan.maxSeats}
                  style={styles.input}
                  value={draftSeats}
                  disabled={isProcessing}
                  onChange={(event) => {
                    setDraftSeats(Number(event.target.value));
                    setPreview(null);
                    setPlanError("");
                  }}
                />
                <p style={styles.muted}>
                  {draftPlan.name} supports 1–{draftPlan.maxSeats} seats.
                </p>
              </div>

              {planError && (
                <p role="alert" style={styles.error}>
                  {planError}
                </p>
              )}

              <button
                type="button"
                style={{ ...styles.primary, marginTop: 10 }}
                onClick={createPreview}
                disabled={isProcessing}
              >
                Preview subscription change
              </button>

              {preview && (
                <div
                  data-testid="proration-preview"
                  style={{
                    marginTop: 16,
                    padding: 15,
                    borderRadius: 10,
                    background: "#f4f6fb",
                    border: "1px solid #e1e7f3",
                  }}
                >
                  <strong style={{ fontSize: 14 }}>Proration preview</strong>
                  <div style={styles.row}>
                    <span style={styles.muted}>Current recurring total</span>
                    <strong>{money(preview.currentTotal)}</strong>
                  </div>
                  <div style={styles.row}>
                    <span style={styles.muted}>New recurring total</span>
                    <strong>{money(preview.newTotal)}</strong>
                  </div>
                  <div style={styles.row}>
                    <span style={styles.muted}>Proration (15 of 30 days)</span>
                    <strong
                      style={{
                        color: preview.amount < 0 ? "#137447" : "#202b3c",
                      }}
                    >
                      {money(preview.amount)}
                    </strong>
                  </div>
                  <p style={styles.muted}>
                    {preview.amount > 0
                      ? "This additional charge will be added as a due invoice."
                      : preview.amount < 0
                        ? "This credit will be applied to your next renewal."
                        : "No proration charge or credit is required."}
                  </p>
                  <button
                    type="button"
                    style={{ ...styles.primary, width: "100%" }}
                    onClick={applyPlanChange}
                  >
                    Confirm subscription change
                  </button>
                </div>
              )}
            </Panel>

            <Panel
              title="Payment methods"
              description="Manage the cards used for subscription payments."
            >
              <div data-testid="payment-methods">
                {methods.map((method) => (
                  <div key={method.id} style={styles.option}>
                    <input
                      type="radio"
                      name="billing-method"
                      aria-label={`${method.label} ending in ${method.last4}`}
                      checked={selectedMethodId === method.id}
                      onChange={() => setSelectedMethodId(method.id)}
                      disabled={isProcessing}
                    />
                    <span style={{ flex: 1, fontSize: 13 }}>
                      <strong>{method.label}</strong>
                      <span style={styles.muted}> ···· {method.last4}</span>
                    </span>
                    <button
                      type="button"
                      style={styles.button}
                      aria-label={`Remove ${method.label} ending in ${method.last4}`}
                      disabled={methods.length <= 1 || isProcessing}
                      onClick={() => removePaymentMethod(method.id)}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="button"
                style={{ ...styles.button, marginTop: 12 }}
                disabled={isProcessing}
                onClick={() => setShowAddMethod((value) => !value)}
              >
                {showAddMethod ? "Cancel" : "＋ Add payment method"}
              </button>

              {showAddMethod && (
                <form
                  data-testid="add-payment-method"
                  onSubmit={addPaymentMethod}
                  style={{ marginTop: 15 }}
                >
                  <label style={styles.label} htmlFor="method-label">
                    Payment method label
                  </label>
                  <input
                    id="method-label"
                    style={{ ...styles.input, marginBottom: 12 }}
                    value={newMethodLabel}
                    onChange={(event) => setNewMethodLabel(event.target.value)}
                  />
                  <label style={styles.label} htmlFor="method-last4">
                    Last four digits
                  </label>
                  <input
                    id="method-last4"
                    style={styles.input}
                    inputMode="numeric"
                    maxLength={4}
                    value={newMethodLast4}
                    onChange={(event) => setNewMethodLast4(event.target.value)}
                  />
                  {methodError && (
                    <p role="alert" style={styles.error}>
                      {methodError}
                    </p>
                  )}
                  <button
                    type="submit"
                    style={{ ...styles.button, marginTop: 11 }}
                  >
                    Save payment method
                  </button>
                </form>
              )}
            </Panel>
          </div>

          <aside>
            <Panel title="Renewal summary">
              <div data-testid="renewal-summary">
                <div style={styles.row}>
                  <span style={styles.muted}>Plan</span>
                  <strong>{currentPlan.name}</strong>
                </div>
                <div style={styles.row}>
                  <span style={styles.muted}>Seats</span>
                  <strong>{seats}</strong>
                </div>
                <div style={styles.row}>
                  <span style={styles.muted}>Price per seat</span>
                  <strong>{money(currentPlan.price)}</strong>
                </div>
                <div style={styles.row}>
                  <span style={styles.muted}>Monthly recurring</span>
                  <strong>{money(recurringTotal)}</strong>
                </div>
                <div style={styles.row}>
                  <span style={styles.muted}>Credit applied</span>
                  <strong>−{money(creditNextRenewal)}</strong>
                </div>
                <hr style={styles.divider} />
                <div style={{ ...styles.row, borderBottom: 0 }}>
                  <strong>Estimated renewal</strong>
                  <strong style={{ fontSize: 18 }}>
                    {money(nextRenewalTotal)}
                  </strong>
                </div>
                <p style={styles.muted}>Renews on {RENEWAL_DATE}</p>
              </div>
            </Panel>

            <Panel
              title="Invoices"
              description="Review and pay your subscription invoices."
            >
              <div data-testid="invoice-list">
                {invoices.map((invoice) => (
                  <div
                    key={invoice.id}
                    style={{
                      padding: "13px 0",
                      borderBottom: "1px solid #edf0f4",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: 8,
                      }}
                    >
                      <strong style={{ fontSize: 13 }}>{invoice.id}</strong>
                      <strong style={{ fontSize: 13 }}>
                        {money(invoice.amount)}
                      </strong>
                    </div>
                    <p style={{ ...styles.muted, margin: "5px 0" }}>
                      {invoice.description}
                    </p>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <span style={styles.muted}>{invoice.date}</span>
                      <span
                        style={{
                          ...styles.badge,
                          color:
                            invoice.status === "Paid"
                              ? "#137447"
                              : invoice.status === "Payment failed"
                                ? "#b42318"
                                : "#a15c00",
                        }}
                      >
                        {invoice.status}
                      </span>
                    </div>
                    {["Due", "Payment failed"].includes(invoice.status) && (
                      <button
                        type="button"
                        style={{
                          ...styles.button,
                          marginTop: 9,
                          width: "100%",
                        }}
                        disabled={isProcessing || !selectedMethod}
                        onClick={() => payInvoice(invoice.id)}
                      >
                        Pay invoice
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </Panel>

            <Panel title="Payment status">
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
                  <p role="status" style={styles.muted}>
                    {paymentMessage}
                  </p>
                )}
                {isProcessing && (
                  <p style={styles.muted}>
                    Please wait while the payment is processed.
                  </p>
                )}
                {paymentStatus === "failed" && (
                  <button
                    type="button"
                    data-testid="retry-payment"
                    style={{ ...styles.primary, width: "100%", marginTop: 9 }}
                    onClick={retryPayment}
                  >
                    Retry payment
                  </button>
                )}
              </div>
            </Panel>

            <Panel title="Cancellation">
              <div data-testid="cancellation-section">
                {subscriptionStatus === "Active" ? (
                  <>
                    <p style={styles.muted}>
                      Cancellation takes effect at the end of your current
                      billing period.
                    </p>
                    <button
                      type="button"
                      style={{ ...styles.button, color: "#b42318" }}
                      onClick={() => setShowCancelDialog(true)}
                    >
                      Cancel subscription
                    </button>
                  </>
                ) : (
                  <>
                    <p style={styles.muted}>
                      Your subscription is scheduled to end on {RENEWAL_DATE}.
                    </p>
                    <button
                      type="button"
                      style={styles.button}
                      onClick={undoCancellation}
                    >
                      Keep my subscription
                    </button>
                  </>
                )}
              </div>
            </Panel>
          </aside>
        </div>
      </div>

      {showCancelDialog && (
        <div style={styles.backdrop}>
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-title"
            style={styles.modal}
            data-testid="cancellation-dialog"
          >
            <h2 id="cancel-title" style={{ fontSize: 20, marginTop: 0 }}>
              Cancel subscription?
            </h2>
            <p style={styles.muted}>
              Your subscription will remain active until {RENEWAL_DATE}. You can
              continue using your plan until then.
            </p>
            <button
              type="button"
              style={{ ...styles.primary, width: "100%" }}
              onClick={confirmCancellation}
            >
              Confirm cancellation
            </button>
            <button
              type="button"
              style={{ ...styles.button, width: "100%", marginTop: 9 }}
              onClick={() => setShowCancelDialog(false)}
            >
              Keep subscription
            </button>
          </section>
        </div>
      )}
    </main>
  );
}
