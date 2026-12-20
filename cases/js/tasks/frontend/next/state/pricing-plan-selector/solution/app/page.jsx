"use client";

import { useState } from "react";
import "./App.css";

import { PLANS, CURRENCY, FEATURES } from "./plan.js";

const formatPrice = (amount) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: CURRENCY,
    maximumFractionDigits: 2,
  }).format(amount);

const getPlan = (id) => PLANS.find((plan) => plan.id === id);

const getPrice = (plan, cycle) =>
  cycle === "yearly" ? plan.yearlyPrice : plan.monthlyPrice;

const getAnnualSavings = (plan) => plan.monthlyPrice * 12 - plan.yearlyPrice;

const getBillingDate = () => {
  const date = new Date();
  date.setMonth(date.getMonth() + 1);
  return date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
};

export default function Page() {
  const [selectedPlan, setSelectedPlan] = useState("pro");
  const [billingCycle, setBillingCycle] = useState("monthly");
  const [subscription, setSubscription] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [message, setMessage] = useState("");

  const selected = getPlan(selectedPlan);

  const active = subscription?.status === "Active";
  const hasSubscription = Boolean(subscription);

  const price = selected ? getPrice(selected, billingCycle) : 0;
  const annualSavings = selected ? getAnnualSavings(selected) : 0;

  const appliedDiscount =
    billingCycle === "yearly" && selected ? annualSavings : 0;

  const handleSelectPlan = (planId) => {
    setSelectedPlan(planId);
    setMessage("");
  };

  const handleBillingChange = (cycle) => {
    setBillingCycle(cycle);
    setMessage("");
  };

  const handleSubscribe = () => {
    if (!selected) {
      setMessage("Please select a valid plan.");
      return;
    }

    if (hasSubscription) {
      setMessage("A subscription already exists.");
      return;
    }

    setDialog("subscribe");
  };

  const confirmSubscription = () => {
    if (hasSubscription || !selected) {
      setMessage("Invalid subscription action.");
      setDialog(null);
      return;
    }

    setSubscription({
      planId: selected.id,
      billingCycle,
      status: "Active",
      price,
      nextBillingDate: getBillingDate(),
    });

    setMessage("Subscription activated successfully.");
    setDialog(null);
  };

  const changeSubscriptionPlan = (direction) => {
    if (!active) {
      setMessage("An active subscription is required.");
      return;
    }

    const currentIndex = PLANS.findIndex(
      (plan) => plan.id === subscription.planId,
    );

    const nextIndex = currentIndex + direction;

    if (nextIndex < 0 || nextIndex >= PLANS.length) {
      setMessage("This plan transition is not available.");
      return;
    }

    const nextPlan = PLANS[nextIndex];

    setSubscription((current) => ({
      ...current,
      planId: nextPlan.id,
      price: getPrice(nextPlan, current.billingCycle),
    }));

    setSelectedPlan(nextPlan.id);
    setMessage(`Subscription changed to ${nextPlan.name} successfully.`);
  };

  const confirmCancellation = () => {
    if (!active) {
      setMessage("No active subscription to cancel.");
      setDialog(null);
      return;
    }

    setSubscription((current) => ({
      ...current,
      status: "Cancelled",
    }));

    setMessage("Subscription cancelled successfully.");
    setDialog(null);
  };

  const reactivateSubscription = () => {
    if (!subscription || subscription.status !== "Cancelled") {
      setMessage("Only cancelled subscriptions can be reactivated.");
      return;
    }

    setSubscription((current) => ({
      ...current,
      status: "Active",
    }));

    setMessage("Subscription reactivated successfully.");
  };

  const currentPlan = subscription ? getPlan(subscription.planId) : null;

  return (
    <main className="app" data-testid="subscription-app">
      <header className="hero">
        <div>
          <span className="eyebrow">SUBSCRIPTION CENTER</span>
          <h1>Manage your plan.</h1>
          <p>
            Find the right plan, manage billing, and keep your subscription
            under control.
          </p>
        </div>

        <div className="hero-badge">
          <span className="hero-dot" />
          Flexible billing
        </div>
      </header>

      {message && (
        <div
          className="message"
          role="status"
          data-testid="subscription-message"
        >
          {message}
          <button
            type="button"
            className="message-close"
            aria-label="Dismiss message"
            onClick={() => setMessage("")}
          >
            ×
          </button>
        </div>
      )}

      {/* Subscription Dashboard */}
      <section
        className="dashboard section"
        data-testid="subscription-dashboard"
      >
        <div className="section-heading">
          <div>
            <span className="eyebrow">OVERVIEW</span>
            <h2>Your subscription</h2>
          </div>

          <span
            className={`status ${active ? "status-active" : "status-inactive"}`}
            data-testid="subscription-status"
          >
            {subscription?.status ?? "No Subscription"}
          </span>
        </div>

        {subscription && currentPlan ? (
          <div className="dashboard-grid">
            <div className="dashboard-card">
              <span>Current Plan</span>
              <strong data-testid="current-plan">{currentPlan.name}</strong>
            </div>

            <div className="dashboard-card">
              <span>Billing Cycle</span>
              <strong data-testid="current-billing-cycle">
                {subscription.billingCycle}
              </strong>
            </div>

            <div className="dashboard-card">
              <span>Subscription Price</span>
              <strong data-testid="current-subscription-price">
                {formatPrice(subscription.price)}
              </strong>
            </div>

            <div className="dashboard-card">
              <span>Next Billing Date</span>
              <strong data-testid="next-billing-date">
                {active ? subscription.nextBillingDate : "Not scheduled"}
              </strong>
            </div>

            <div
              className="dashboard-card dashboard-wide"
              data-testid="plan-change-options"
            >
              <span>Available Plan Changes</span>
              <strong>
                {active
                  ? PLANS.filter((plan) => plan.id !== subscription.planId)
                      .map((plan) => plan.name)
                      .join(" · ")
                  : "No active plan changes"}
              </strong>
            </div>
          </div>
        ) : (
          <div className="empty-state" data-testid="subscription-empty">
            <div className="empty-icon">↗</div>
            <h3>No active subscription</h3>
            <p>Select a plan below to unlock your workspace.</p>
          </div>
        )}
      </section>

      {/* Billing Cycle */}
      <section className="section" data-testid="billing-cycle-selector">
        <div className="section-heading">
          <div>
            <span className="eyebrow">BILLING</span>
            <h2>Choose your billing cycle</h2>
          </div>
        </div>

        <div className="billing-toggle">
          <button
            type="button"
            data-testid="billing-monthly"
            className={billingCycle === "monthly" ? "chosen" : ""}
            aria-pressed={billingCycle === "monthly"}
            onClick={() => handleBillingChange("monthly")}
          >
            Monthly
          </button>

          <button
            type="button"
            data-testid="billing-yearly"
            className={billingCycle === "yearly" ? "chosen" : ""}
            aria-pressed={billingCycle === "yearly"}
            onClick={() => handleBillingChange("yearly")}
          >
            Yearly <span className="discount-pill">Save 2 months</span>
          </button>
        </div>

        {selected && (
          <div className="billing-details">
            <div>
              <span>Original Annual Price</span>
              <strong data-testid="original-price">
                {formatPrice(selected.monthlyPrice * 12)}
              </strong>
            </div>

            <div>
              <span>Discounted Annual Price</span>
              <strong data-testid="discounted-price">
                {formatPrice(selected.yearlyPrice)}
              </strong>
            </div>

            <div>
              <span>Annual Savings</span>
              <strong className="savings" data-testid="annual-savings">
                {formatPrice(annualSavings)}
              </strong>
            </div>
          </div>
        )}
      </section>

      {/* Plan Catalog */}
      <section className="section" data-testid="plan-catalog">
        <div className="section-heading">
          <div>
            <span className="eyebrow">PLANS</span>
            <h2>Find your perfect fit</h2>
          </div>
          <span className="muted">3 available plans</span>
        </div>

        <div className="plan-grid">
          {PLANS.map((plan, index) => {
            const isSelected = selectedPlan === plan.id;

            return (
              <article
                key={plan.id}
                className={`plan-card ${
                  isSelected ? "plan-selected" : ""
                } ${index === 1 ? "plan-featured" : ""}`}
                data-testid={`plan-card-${plan.id}`}
              >
                {index === 1 && <span className="popular">MOST POPULAR</span>}

                <h3>{plan.name}</h3>
                <p className="plan-description">
                  {index === 0
                    ? "Everything you need to get started."
                    : index === 1
                      ? "For growing teams and ambitious projects."
                      : "Maximum power for your entire organization."}
                </p>

                <div className="plan-price">
                  <strong>{formatPrice(getPrice(plan, billingCycle))}</strong>
                  <span>/{billingCycle === "yearly" ? "year" : "month"}</span>
                </div>

                <span
                  className="selected-indicator"
                  data-testid="selected-plan-indicator"
                >
                  {isSelected ? "✓ Selected Plan" : " "}
                </span>

                <button
                  type="button"
                  className={isSelected ? "btn-selected" : "btn-outline"}
                  data-testid={`select-plan-${plan.id}`}
                  aria-pressed={isSelected}
                  onClick={() => handleSelectPlan(plan.id)}
                >
                  {isSelected ? "Selected" : "Select Plan"}
                </button>

                <div className="plan-features">
                  <h4>What's included</h4>

                  <p>✓ {plan.features.storage} storage</p>
                  <p>✓ {plan.features.teamMembers} team members</p>
                  <p>✓ {plan.features.projects} projects</p>
                  <p>
                    {plan.features.premiumSupport
                      ? "✓ Premium support"
                      : "— Standard support"}
                  </p>
                </div>

                <div className="limitations">
                  <h4>Limitations</h4>
                  {plan.limitations.length > 0 ? (
                    plan.limitations.map((item) => <p key={item}>• {item}</p>)
                  ) : (
                    <p>No major limitations</p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Feature Comparison */}
      <section className="section" data-testid="feature-comparison">
        <div className="section-heading">
          <div>
            <span className="eyebrow">COMPARE</span>
            <h2>Compare plan features</h2>
          </div>
        </div>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Features</th>

                {PLANS.map((plan) => (
                  <th
                    key={plan.id}
                    className={
                      selectedPlan === plan.id ? "selected-plan-column" : ""
                    }
                    data-testid={
                      selectedPlan === plan.id
                        ? "selected-plan-column"
                        : undefined
                    }
                  >
                    {plan.name}
                    {selectedPlan === plan.id && (
                      <span className="table-selected">Selected</span>
                    )}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {FEATURES.map((feature) => (
                <tr key={feature.id} data-testid={`feature-row-${feature.id}`}>
                  <td>{feature.label}</td>

                  {PLANS.map((plan) => {
                    const value = plan.features[feature.id];

                    return (
                      <td
                        key={plan.id}
                        className={
                          selectedPlan === plan.id ? "selected-plan-column" : ""
                        }
                        data-testid={`feature-value-${plan.id}-${feature.id}`}
                      >
                        {typeof value === "boolean" ? (
                          <span
                            className={value ? "check" : "cross"}
                            aria-label={value ? "Included" : "Not included"}
                          >
                            {value ? "✓" : "—"}
                          </span>
                        ) : (
                          value
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Subscription Summary */}
      <section
        className="section summary-section"
        data-testid="subscription-summary"
      >
        <div>
          <span className="eyebrow">YOUR SELECTION</span>
          <h2>Subscription summary</h2>
          <p className="muted">Review your selection before continuing.</p>
        </div>

        <div className="summary-content">
          <div className="summary-row">
            <span>Selected Plan</span>
            <strong data-testid="selected-plan">
              {selected?.name ?? "None"}
            </strong>
          </div>

          <div className="summary-row">
            <span>Billing Cycle</span>
            <strong data-testid="selected-billing-cycle">{billingCycle}</strong>
          </div>

          <div className="summary-row">
            <span>Subscription Price</span>
            <strong data-testid="summary-price">{formatPrice(price)}</strong>
          </div>

          <div className="summary-row">
            <span>Applied Discount</span>
            <strong data-testid="summary-discount">
              {formatPrice(appliedDiscount)}
            </strong>
          </div>

          <div className="summary-row summary-total">
            <span>Total Amount</span>
            <strong data-testid="summary-total">
              {formatPrice(price)}
              <small>/{billingCycle === "yearly" ? "year" : "month"}</small>
            </strong>
          </div>

          <button
            type="button"
            className="btn-primary full-width"
            data-testid="subscribe-button"
            disabled={!selected || hasSubscription}
            onClick={handleSubscribe}
          >
            {hasSubscription ? "Subscription Exists" : "Subscribe Now"}
          </button>

          <p className="summary-note">
            {billingCycle === "yearly"
              ? "Billed annually. Your savings are already applied."
              : "Billed monthly. Change to yearly to save."}
          </p>
        </div>
      </section>

      {/* Subscription Management */}
      <section className="section" data-testid="subscription-management">
        <div className="section-heading">
          <div>
            <span className="eyebrow">ACCOUNT</span>
            <h2>Subscription management</h2>
          </div>
        </div>

        <div className="management-actions">
          <button
            type="button"
            className="btn-outline"
            data-testid="upgrade-plan"
            disabled={!active || subscription.planId === "premium"}
            onClick={() => changeSubscriptionPlan(1)}
          >
            Upgrade Plan
          </button>

          <button
            type="button"
            className="btn-outline"
            data-testid="downgrade-plan"
            disabled={!active || subscription.planId === "basic"}
            onClick={() => changeSubscriptionPlan(-1)}
          >
            Downgrade Plan
          </button>

          <button
            type="button"
            className="btn-danger"
            data-testid="cancel-subscription"
            disabled={!active}
            onClick={() => setDialog("cancel")}
          >
            Cancel Subscription
          </button>

          <button
            type="button"
            className="btn-primary"
            data-testid="reactivate-subscription"
            disabled={!subscription || subscription.status !== "Cancelled"}
            onClick={reactivateSubscription}
          >
            Reactivate Subscription
          </button>
        </div>
      </section>

      {/* Confirmation Dialog */}
      {dialog && (
        <div
          className="modal-backdrop"
          data-testid={
            dialog === "subscribe"
              ? "subscription-confirmation"
              : "cancellation-confirmation"
          }
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setDialog(null);
            }
          }}
        >
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
          >
            <button
              type="button"
              className="modal-close"
              aria-label="Close dialog"
              data-testid="close-confirmation-dialog"
              onClick={() => setDialog(null)}
            >
              ×
            </button>

            <span className="eyebrow">
              {dialog === "subscribe"
                ? "SUBSCRIPTION CONFIRMATION"
                : "CANCEL SUBSCRIPTION"}
            </span>

            <h2 id="modal-title">
              {dialog === "subscribe"
                ? "Confirm your subscription"
                : "Are you sure you want to cancel?"}
            </h2>

            {dialog === "subscribe" ? (
              <>
                <div className="modal-details">
                  <div className="summary-row">
                    <span>Plan</span>
                    <strong>{selected?.name}</strong>
                  </div>

                  <div className="summary-row">
                    <span>Billing Cycle</span>
                    <strong>{billingCycle}</strong>
                  </div>

                  <div className="summary-row">
                    <span>Price</span>
                    <strong>{formatPrice(price)}</strong>
                  </div>

                  <div className="summary-row">
                    <span>Discount</span>
                    <strong>{formatPrice(appliedDiscount)}</strong>
                  </div>

                  <div className="summary-row summary-total">
                    <span>Total</span>
                    <strong>{formatPrice(price)}</strong>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn-primary full-width"
                  data-testid="confirm-subscription"
                  onClick={confirmSubscription}
                >
                  Confirm Subscription
                </button>
              </>
            ) : (
              <>
                <p>
                  Your subscription will be marked as cancelled. You can
                  reactivate it later.
                </p>

                <button
                  type="button"
                  className="btn-danger full-width"
                  data-testid="confirm-cancellation"
                  onClick={confirmCancellation}
                >
                  Confirm Cancellation
                </button>
              </>
            )}

            <button
              type="button"
              className="btn-outline full-width modal-secondary"
              data-testid="cancel-subscription-action"
              onClick={() => setDialog(null)}
            >
              Cancel Action
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
