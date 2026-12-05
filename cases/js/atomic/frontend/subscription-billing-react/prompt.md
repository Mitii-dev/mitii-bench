# Subscription Billing

Build an interactive subscription management portal in `src/App.jsx` using React.

## 1. Subscription plans

Provide three monthly plans:

| Plan     | Price per seat | Maximum seats |
| -------- | -------------: | ------------: |
| Starter  |            $12 |             3 |
| Pro      |            $24 |            10 |
| Business |            $39 |            25 |

Initialize the subscription on Pro with five seats.

Display the current plan, billing interval, subscription status, and next renewal date.

## 2. Seat allocation

- Allow customers to change the number of allocated seats.
- Minimum allocation is one seat.
- Enforce the selected plan's maximum seat limit.
- Recalculate the recurring subscription amount when seats change.
- Reject invalid seat counts and explain the validation error.

## 3. Upgrades, downgrades, and proration

- Allow customers to select a different plan and seat count.
- Provide a proration preview before applying changes.
- Use a deterministic 30-day billing cycle with 15 days remaining.
- Calculate proration as:

  `(new monthly price - current monthly price) × new seat count × 15 / 30`

- Positive amounts are additional charges.
- Negative amounts are credits applied to the next renewal.
- Display the current subscription, proposed subscription, proration amount, and next renewal estimate.
- Require explicit confirmation before applying a change.
- Create a due invoice when a positive proration charge is generated.
- Do not create a charge when the proration amount is zero or negative.

## 4. Renewal summary

Display:

- Current plan and seat count.
- Monthly price per seat.
- Recurring monthly total.
- Next renewal date.
- Any credit applied to the next renewal.

Use December 31, 2026 as the fixed renewal date.

## 5. Payment methods

- Display at least two saved mock payment methods.
- Allow selecting a payment method.
- Allow adding a payment method with a label and exactly four numeric last digits.
- Allow removing payment methods.
- Never allow removal of the final available payment method.
- Keep a valid selected method after removal.

## 6. Invoices

- Display invoice reference, date, description, amount, and status.
- Include an initial due invoice for $120.
- Support invoice statuses: Due, Processing, Paid, and Payment failed.
- Allow customers to pay due or failed invoices.
- Update invoice status when payment processing completes.
- Generate a unique invoice reference for positive proration charges.

## 7. Failed-payment recovery

- Simulate payment asynchronously with an 800 ms delay.
- A payment method ending in `0002` must fail on its first attempt.
- Retrying the same invoice must succeed.
- Other payment methods succeed on their first attempt.
- Prevent duplicate payment submissions while processing.
- Display the payment status and a useful failure message.
- Provide a retry action after a failed payment.
- Preserve subscription and invoice information after failure.
- Do not require re-authentication for retries.

## 8. Cancellation

- Require explicit confirmation before cancellation.
- Schedule cancellation for the end of the current billing period.
- Keep the subscription active until the renewal date.
- Display the scheduled cancellation status.
- Allow customers to undo a scheduled cancellation before the renewal date.

## Required test IDs

Use these exact IDs:

- `subscription-dashboard`
- `current-plan`
- `plan-selection`
- `seat-allocation`
- `proration-preview`
- `renewal-summary`
- `payment-methods`
- `add-payment-method`
- `invoice-list`
- `payment-status`
- `retry-payment`
- `cancellation-section`
- `cancellation-dialog`

## Implementation constraints

- Implement the application in `src/App.jsx`.
- Use React state for interactive behavior.
- Use inline styles; do not create a separate CSS file.
- Use deterministic local state; no backend or external billing API.
- Do not add dependencies beyond the starter.
- Clean up asynchronous timers when they are no longer needed.
