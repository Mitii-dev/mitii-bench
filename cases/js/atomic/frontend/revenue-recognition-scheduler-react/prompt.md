# Revenue Recognition Schedule Builder

Build a Revenue Recognition Schedule Builder that creates schedules from customer contract terms and supports contract modifications and cancellations.

Implement the application in `src/App.jsx` using React. Use deterministic sample data and client-side state. Do not require a backend or additional packages.

## 1. Contract Portfolio

Display a portfolio of contracts with:

- Contract reference
- Customer
- Contract start and end dates
- Transaction price
- Recognition method
- Contract status
- Recognized revenue
- Unrecognized revenue

Include at least four sample contracts with different dates, amounts, recognition methods, and statuses.

Selecting a contract must display its terms, schedule, modification history, and cancellation details when applicable.

## 2. Contract Terms

Support these recognition methods:

### Straight-line

Recognize the transaction price over the contract service period, allocated by the number of service days in each calendar month. The schedule must cover the contract start and end dates inclusively.

Use currency precision to two decimal places. Ensure the sum of schedule entries equals the transaction price exactly after rounding; apply any rounding remainder to the final eligible period.

### Milestone

Recognize revenue when configured milestones are reached. Each milestone must have a description, target date, amount, and completion state.

The sum of milestone amounts must equal the contract transaction price. Do not recognize an incomplete milestone. Prevent schedule generation when milestone amounts do not reconcile to the transaction price.

## 3. Recognition Schedule

Generate a schedule containing:

- Recognition date or period
- Opening unrecognized balance
- Scheduled revenue
- Recognized revenue
- Closing unrecognized balance
- Schedule entry status

Support these schedule entry states:

- Scheduled
- Recognized
- Adjusted
- Cancelled

Allow users to recognize an eligible scheduled entry. A scheduled entry must not be recognized more than once. Recognition must update contract totals and the audit log.

Do not allow recognition after the contract cancellation date.

## 4. Contract Modifications

Allow a user to modify an existing contract's transaction price, end date, or both. A modification must include an effective date and a reason.

Support two accounting treatments:

### Prospective

- Preserve all revenue already recognized.
- Preserve schedule entries before the modification effective date.
- Recalculate only the unrecognized balance from the effective date onward.
- Allocate the remaining transaction price over the remaining service period, using the revised end date.
- Do not create a catch-up adjustment for prior periods.

### Cumulative Catch-up

- Preserve the revenue already recognized in the ledger.
- Recalculate cumulative revenue that should have been recognized through the modification effective date using the revised transaction price and revised service period.
- Post the difference between the recalculated cumulative amount and revenue already recognized as one adjustment on the effective date.
- Recalculate future scheduled revenue so that the revised total contract consideration reconciles.
- Never rewrite or delete historical recognition entries.

Reject modifications with an effective date before the contract start date, after its end date, or on/after its cancellation date. Reject a revised end date earlier than the effective date. Reject invalid or negative transaction prices.

Store every modification in an immutable modification history with its date, reason, previous terms, revised terms, and selected treatment.

## 5. Cancellation

Allow an active contract to be cancelled with an effective date and reason.

- Preserve all recognized revenue entries.
- Remove or mark as Cancelled all scheduled entries after the cancellation date.
- If cancellation occurs during a service period, prorate that period's eligible revenue by service days through the cancellation date, inclusive.
- Do not recognize revenue after the cancellation date.
- Reconcile the remaining unrecognized balance and show the cancelled amount separately.
- Prevent duplicate cancellation and further modifications after cancellation.

## 6. Validation and Reconciliation

Validate:

- Contract start date is before or equal to end date.
- Transaction price is a valid non-negative amount.
- Milestone amounts reconcile to the transaction price.
- Milestone dates fall within the contract service period.
- Recognition amounts never cause cumulative recognized revenue to exceed the applicable contract consideration, except for a clearly identified cumulative catch-up adjustment.
- Schedule totals, recognized revenue, and unrecognized revenue reconcile.
- A cancelled contract cannot receive new recognition entries.

Show actionable validation messages. Invalid actions must not mutate contract data.

## 7. Audit Log

Record:

- Schedule generation
- Revenue recognition
- Contract modifications
- Cumulative catch-up adjustments
- Cancellation
- Validation failures

Each entry must include the contract reference, action, description, and timestamp. Display newest entries first.

## 8. Interface

Organize the application into:

- Contract Portfolio
- Contract Details
- Recognition Schedule
- Contract Modifications
- Cancellation
- Audit Log

Include summary values for total contract value, recognized revenue, unrecognized revenue, and cancelled amounts.

Provide a reset action that restores the original sample contracts and clears generated activity.

Use accessible labels and semantic controls. Keep styling in `src/App.jsx`; do not create a separate CSS file.

The application must run using the React starter without a backend.
