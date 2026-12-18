# Pricing Plan Selector

## Goal

Allow users to select pricing plans and switch between monthly and yearly billing.

## Starter

`next-js` — Next.js App Router — implement in `app/page.jsx`.

## Packages

_None beyond the starter._

## How we check

- Project build.
- Default Basic plan selection.
- Monthly pricing for the selected plan.
- Switching to yearly billing.
- Correct yearly pricing.
- Preserving the selected plan when billing changes.
- Updating the price when selecting another plan.
- Switching back to monthly billing.

## Local verify

```bash
pnpm case:validate
pnpm case:dry-run frontend-pricing-plan-selector-next
```
