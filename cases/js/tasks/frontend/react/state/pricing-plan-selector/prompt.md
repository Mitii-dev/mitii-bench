# Subscription Plan Management App

Build a functional Subscription Plan Management App using React and JavaScript.

## Required Features & Test IDs

### 1. Subscription Dashboard

- **Dashboard** (`data-testid="subscription-dashboard"`):
  - Current Plan (`current-plan`)
  - Subscription Status (`subscription-status`)
  - Billing Cycle (`current-billing-cycle`)
  - Current Subscription Price (`current-subscription-price`)
  - Next Billing Date (`next-billing-date`)
  - Available Upgrade/Downgrade Options (`plan-change-options`)
- All values must update dynamically based on subscription state.
- Display an appropriate empty state when no active subscription exists.

### 2. Plan Catalog

- **Plan Catalog** (`data-testid="plan-catalog"`):
  - Display Basic, Pro, and Premium plans.
  - Each plan displays its name, price, features, and limitations.
  - Each plan has a Select Plan button.
  - Only one plan can be selected at a time.
  - Selected Plan (`selected-plan`)
  - Plan Selection Button (`select-plan-{planId}`)
  - Selected Plan Indicator (`selected-plan-indicator`)
- Selecting a plan must update the selection and pricing summary.

### 3. Billing Cycle

- **Billing Cycle Selector** (`data-testid="billing-cycle-selector"`):
  - Monthly Billing (`billing-monthly`)
  - Yearly Billing (`billing-yearly`)
  - Selected Billing Cycle (`selected-billing-cycle`)
  - Switching billing cycles updates all displayed prices.
  - Yearly billing offers a discount compared to monthly billing.
  - Display Original Price (`original-price`)
  - Display Discounted Price (`discounted-price`)
  - Display Annual Savings (`annual-savings`)
  - Ensure all calculations are accurate.

### 4. Feature Comparison

- **Feature Comparison Table** (`data-testid="feature-comparison"`):
  - Compare features and limitations across all plans.
  - Include storage capacity, team members, projects, and premium support.
  - Display whether each plan supports a feature.
  - Highlight the currently selected plan.
  - Feature Row (`feature-row-{featureId}`)
  - Feature Value (`feature-value-{planId}-{featureId}`)
  - Selected Plan Column (`selected-plan-column`)

### 5. Subscription Summary

- **Subscription Summary** (`data-testid="subscription-summary"`):
  - Selected Plan (`summary-plan`)
  - Billing Cycle (`summary-billing-cycle`)
  - Subscription Price (`summary-price`)
  - Applied Discount (`summary-discount`)
  - Total Amount (`summary-total`)
  - Subscribe Button (`subscribe-button`)
- Summary values must remain synchronized with plan selection and billing cycle.
- Subscribe button must be disabled if no valid plan is selected or a subscription is already active.

### 6. Subscription Confirmation

- **Confirmation Dialog** (`data-testid="subscription-confirmation"`):
  - Display selected plan, billing cycle, price, and discount.
  - Confirm Subscription (`confirm-subscription`)
  - Cancel Subscription Action (`cancel-subscription-action`)
  - Close Dialog (`close-confirmation-dialog`)
- Confirmation must activate the selected subscription.
- Cancelling or closing the dialog must not activate the subscription.
- Prevent duplicate subscriptions.

### 7. Subscription Management

- **Subscription Management** (`data-testid="subscription-management"`):
  - Upgrade Plan (`upgrade-plan`)
  - Downgrade Plan (`downgrade-plan`)
  - Cancel Subscription (`cancel-subscription`)
  - Reactivate Subscription (`reactivate-subscription`)
- Users can upgrade or downgrade an active subscription.
- Plan changes must update the dashboard and subscription summary.
- Cancellation must change the subscription status to Cancelled.
- Cancelled subscriptions must not be treated as active.
- Users can reactivate a cancelled subscription.
- Display a confirmation dialog before cancelling a subscription.

### 8. Validation & State Handling

- Display appropriate messages for invalid subscription actions.
- Prevent duplicate subscriptions.
- Prevent invalid plan transitions.
- Disable actions when they are not applicable.
- Display appropriate empty, pending, active, and cancelled states.
- Ensure all displayed values remain synchronized with application state.

## Technical Requirements

- Use React and JavaScript.
- Use a predefined dataset for plans, features, and pricing from `../src/plans.js`.
- Do not hardcode dynamic UI values separately from the dataset.
- Subscription actions must update the application state and UI dynamically.

## Expected Outcome

Build a functional subscription management application that supports plan selection, billing calculations, feature comparisons, subscription activation, upgrades, downgrades, cancellations, and reactivation.

The application must provide enough meaningful state transitions and interactions to support comprehensive React and WebdriverIO functional and regression testing.
