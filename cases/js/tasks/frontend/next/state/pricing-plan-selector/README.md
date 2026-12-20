# Pricing Plan Selector

## Goal

Build a functional subscription plan management app that allows users to browse and compare plans, select billing cycles, subscribe, and manage their subscriptions.

## Starter

`next-js` — Next.js App Router — implement in `app/page.jsx`.

## Packages

_None beyond the starter._

## How we check

- Project build.
- Initial subscription dashboard and empty state.
- Displaying Basic, Pro, and Premium plans with features and pricing.
- Selecting a plan and updating the subscription summary.
- Switching between monthly and yearly billing.
- Correct yearly pricing, discounts, and annual savings.
- Preserving the selected plan when billing changes.
- Feature comparison across plans and highlighting the selected plan.
- Subscription summary synchronization with selected plan and billing cycle.
- Subscription confirmation and activation.
- Preventing duplicate or invalid subscription actions.
- Upgrading and downgrading subscriptions.
- Cancelling and reactivating subscriptions.
- Correct dashboard status and subscription details after management actions.
- Disabling unavailable actions and handling invalid transitions.

## Local verify

```bash
pnpm case:validate
pnpm case:dry-run frontend-pricing-plan-selector-next
```
