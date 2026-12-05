# Commission Clawback Calculator

Build a React commission clawback calculator in `src/App.jsx`. It must calculate commission reversals caused by refunds, cancellations, and commission-plan threshold changes, and maintain an audit trail of every adjustment.

## Commission Rules

Use a progressive commission plan:

- First $50,000 in eligible sales: 5%.
- Next $50,000: 7%.
- Eligible sales above $100,000: 10%.

Calculate commission marginally across tiers. For example, $120,000 in eligible sales earns $9,000.

Initial sales transactions:

| Transaction | Customer          |  Amount |
| ----------- | ----------------- | ------: |
| TXN-1001    | Northstar Systems | $60,000 |
| TXN-1002    | BluePeak Health   | $50,000 |
| TXN-1003    | Vertex Analytics  | $30,000 |

Initial eligible sales are $140,000. Initial commission paid is $10,000.

## Requirements

### 1. Dashboard

Display:

- Total original sales.
- Current eligible sales.
- Commission paid.
- Commission currently earned.
- Total commission recovered.
- Outstanding clawback.

Outstanding clawback is:

`max(commission paid - commission currently earned - commission recovered, 0)`

Format currency values consistently to two decimal places.

### 2. Refunds

Allow the user to select a transaction and enter a refund amount.

- A refund must be greater than zero.
- A refund cannot exceed the transaction's remaining eligible amount.
- Applying a refund reduces eligible sales by that amount.
- Recalculate earned commission and outstanding clawback.
- Reject invalid amounts without changing transaction balances or the audit history.

### 3. Cancellations

Allow the user to cancel a transaction.

- Cancellation reverses the transaction's entire remaining eligible amount.
- A fully refunded or cancelled transaction cannot be cancelled again.
- Recalculate earned commission and outstanding clawback.
- Record the cancellation as an adjustment.

### 4. Commission threshold changes

Provide editable controls for:

- First tier upper limit.
- Second tier upper limit.
- First tier rate.
- Second tier rate.
- Top tier rate.

Validate that both thresholds are positive, the second threshold is greater than the first, and all rates are between 0 and 100.

When the user applies a new plan:

- Recalculate earned commission against current eligible sales.
- Recalculate outstanding clawback.
- Preserve previously recorded refunds, cancellations, and recoveries.
- Add a threshold-change entry to the audit trail.

### 5. Audit Trail

Every successfully applied refund, cancellation, or threshold change must create an audit entry containing:

- Unique entry ID.
- Adjustment type.
- Affected transaction or commission plan.
- Adjustment description.
- Eligible sales after the adjustment.
- Earned commission after the adjustment.
- Clawback amount recovered by that adjustment.
- Timestamp.

Rejected actions must not create audit entries.

Display the audit trail in reverse chronological order.

### 6. Reset

Provide a reset action that restores the initial transactions, commission plan, paid commission, and empty audit trail.

## Accessibility and Interaction

- Use semantic headings, labels, buttons, inputs, and tables.
- Associate every input with an accessible label.
- Display validation and success feedback in the interface.
- Disable cancellation for transactions with no remaining eligible balance.
- Ensure all calculations update immediately after a successful adjustment.
- Keep all implementation and styling in `src/App.jsx`. Do not create a separate CSS file.

## Runtime

Implement the application in `src/App.jsx` using the provided React starter and standard React APIs. Do not add external dependencies.
