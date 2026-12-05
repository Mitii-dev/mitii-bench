# Transactional UI State

Build a bank transfer console that demonstrates transactional state management, including nested transactions, commit, rollback, and recovery after failed operations.

Implement the application in `src/App.jsx`.

## Initial account state

Initialize these accounts with the following balances:

| Account | Initial balance |
| ------- | --------------: |
| Alice   |         $100.00 |
| Bob     |         $100.00 |
| Carol   |         $100.00 |

Display both the current working balance and the last committed balance for every account.

## Transaction lifecycle

Provide a Begin transaction button.

- When no transaction is active, it begins an outer transaction.
- When a transaction is already active, it begins a nested transaction.
- Beginning a transaction creates a savepoint from the current working balances.
- Support a maximum depth of 3, including the outer transaction.
- Reject attempts to begin a fourth level without changing balances or transaction depth.

Provide Commit and Rollback buttons.

### Commit

- Committing a nested transaction closes only the current nested level.
- Changes from a committed nested transaction remain part of its parent transaction.
- Committing the outer transaction persists the working balances as the new committed balances and closes the transaction.
- Reject commit when no transaction is active.

### Rollback

- Rolling back a nested transaction restores the balances captured when that nested transaction began, then closes only that nested level.
- Rolling back the outer transaction restores the balances captured when the outer transaction began and closes all transaction levels.
- Reject rollback when no transaction is active.

## Transfers

Provide a transfer form with:

- Source account selector.
- Destination account selector.
- Transfer amount.
- Transfer button.

Rules:

- Transfers are permitted only while a transaction is active.
- The amount must be a valid positive monetary amount with at most two decimal places.
- Source and destination accounts must be different.
- The source account must have sufficient funds.
- A valid transfer deducts the amount from the source and adds it to the destination in working balances.
- A failed transfer must not change any account balance or transaction depth.
- A failed transfer must not close, commit, or roll back any transaction.
- The user must be able to perform a valid transfer after a failed operation and continue the transaction.

## Transaction information

Display:

- Current transaction depth.
- Working balance for every account.
- Last committed balance for every account.
- A status message describing the latest action, rejection, commit, or rollback.

## Required test IDs

Use these exact `data-testid` values:

- `begin-transaction`
- `commit-transaction`
- `rollback-transaction`
- `transaction-depth`
- `transaction-status`
- `transfer-form`
- `transfer-from`
- `transfer-to`
- `transfer-amount`
- `transfer-submit`

For each account, use:

- `working-balance-{accountId}`
- `committed-balance-{accountId}`

The account IDs are `alice`, `bob`, and `carol`.

## Accessibility

- Associate visible labels with all form controls.
- Use semantic buttons and form elements.
- Expose transaction feedback through an `aria-live` status region.
- Do not communicate transaction state using color alone.

## Constraints

- Implement all transaction behavior in `src/App.jsx`.
- Use React state management.
- Do not use external state-management libraries.
- Keep the nesting limit fixed at 3.
- Do not mutate existing account balance objects or transaction snapshots.
