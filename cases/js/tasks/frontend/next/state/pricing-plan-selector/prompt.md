Implement a pricing plan selector with monthly and yearly billing options.

- **Basic Plan** (`data-testid="plan-option-basic"`): Costs $10 per month or $100 per year.
- **Pro Plan** (`data-testid="plan-option-pro"`): Costs $20 per month or $200 per year.
- **Premium Plan** (`data-testid="plan-option-premium"`): Costs $30 per month or $300 per year.
- **Plan Selection**: Allow users to select a pricing plan. The Basic plan must be selected initially.
- **Billing Toggle** (`data-testid="billing-monthly"` and `data-testid="billing-yearly"`): Allows users to switch between monthly and yearly billing.
- **Selected Plan** (`data-testid="selected-plan"`): Displays the currently selected plan.
- **Displayed Price** (`data-testid="plan-price"`): Displays the price for the selected plan and billing cycle.
- **Billing Period** (`data-testid="billing-period"`): Indicates whether the displayed price is monthly or yearly.
- Changing the billing cycle must preserve the selected plan.
- Changing the selected plan must update the displayed price according to the active billing cycle.

For `next-js`, use the existing Next.js App Router starter. Implement the page in `app/page.jsx` as a Client Component.
