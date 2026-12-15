"use client";

import { useState } from "react";

const plans = [
  {
    id: "basic",
    name: "Basic",
    monthlyPrice: 10,
    yearlyPrice: 100,
  },
  {
    id: "pro",
    name: "Pro",
    monthlyPrice: 20,
    yearlyPrice: 200,
  },
  {
    id: "premium",
    name: "Premium",
    monthlyPrice: 30,
    yearlyPrice: 300,
  },
];

export default function Page() {
  const [selectedPlan, setSelectedPlan] = useState("basic");
  const [billingCycle, setBillingCycle] = useState("monthly");

  const currentPlan = plans.find((plan) => plan.id === selectedPlan);

  const price =
    billingCycle === "monthly"
      ? currentPlan.monthlyPrice
      : currentPlan.yearlyPrice;

  return (
    <main style={{ maxWidth: "700px", margin: "2rem auto", padding: "1rem" }}>
      <h1>Choose Your Plan</h1>

      <div style={{ display: "flex", gap: "1rem", marginBottom: "2rem" }}>
        <button
          type="button"
          data-testid="billing-monthly"
          aria-pressed={billingCycle === "monthly"}
          onClick={() => setBillingCycle("monthly")}
        >
          Monthly
        </button>

        <button
          type="button"
          data-testid="billing-yearly"
          aria-pressed={billingCycle === "yearly"}
          onClick={() => setBillingCycle("yearly")}
        >
          Yearly
        </button>
      </div>

      <section style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
        {plans.map((plan) => (
          <button
            key={plan.id}
            type="button"
            data-testid={`plan-option-${plan.id}`}
            aria-pressed={selectedPlan === plan.id}
            onClick={() => setSelectedPlan(plan.id)}
            style={{
              padding: "1rem",
              border:
                selectedPlan === plan.id
                  ? "2px solid #2563eb"
                  : "1px solid #ccc",
              borderRadius: "8px",
            }}
          >
            {plan.name}
          </button>
        ))}
      </section>

      <section style={{ marginTop: "2rem" }}>
        <h2>Selected Plan</h2>
        <p data-testid="selected-plan">{currentPlan.name}</p>

        <h2>Price</h2>
        <p data-testid="plan-price">${price}</p>

        <p data-testid="billing-period">
          {billingCycle === "monthly" ? "month" : "year"}
        </p>
      </section>
    </main>
  );
}
