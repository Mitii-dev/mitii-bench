# Contract Renewal Management

Build a contract renewal workbench in `src/App.jsx` using React.

The workbench must help a contracts team monitor contract terms, identify
renewal and notice deadlines, and record renewal approval decisions.

## Functional requirements

### 1. Contract data and analysis

Export a pure function named `analyzeContracts(contracts, asOfDate)`.

Each contract contains:

- `id`: unique non-empty string
- `name`: non-empty contract name
- `vendor`: non-empty vendor name
- `owner`: non-empty internal owner
- `startDate`: ISO date (`YYYY-MM-DD`)
- `endDate`: ISO date (`YYYY-MM-DD`)
- `noticePeriodDays`: non-negative integer
- `renewalWindowDays`: positive integer
- `renewalTermMonths`: positive integer
- `annualValueCents`: non-negative safe integer
- `autoRenew`: boolean
- `approvalStatus`: `pending`, `approved`, or `rejected`

The `asOfDate` argument is an ISO date string.

For every contract, calculate:

- `noticeDeadline`: `endDate` minus `noticePeriodDays`
- `renewalWindowStart`: `endDate` minus `renewalWindowDays`
- `daysUntilExpiry`: calendar-day difference between `asOfDate` and `endDate`
- `daysUntilNotice`: calendar-day difference between `asOfDate` and `noticeDeadline`

Use UTC calendar dates for date calculations to avoid timezone-dependent results.

Assign exactly one lifecycle status using this precedence:

1. `expired`: the end date is before the reference date.
2. `notice-overdue`: the notice deadline is before the reference date and the contract has not expired.
3. `notice-due`: the reference date is within 30 days before or on the notice deadline.
4. `renewal-window`: the reference date is on or after the renewal-window start and before the notice-due period.
5. `upcoming`: none of the above.

Return an object with:

- `contracts`: enriched contract records containing all calculated fields and lifecycle status.
- `summary`: `totalContracts`, `activeContracts`, `expiredContracts`,
  `renewalWindowCount`, `noticeDueCount`, `noticeOverdueCount`,
  `pendingApprovals`, and `totalAnnualValueCents`.

`activeContracts` includes contracts whose end date is on or after the reference date.

Do not mutate the input array or its records.

Validate inputs and throw a descriptive `Error` for invalid dates, invalid fields,
duplicate IDs, unsupported approval statuses, or invalid numeric values.

### 2. Workbench UI

Render a workbench with:

- A summary section showing total contracts, active contracts, expired contracts,
  contracts in renewal window, notice deadlines requiring attention, pending
  approvals, and total annual contract value.
- A contract table showing contract name, vendor, owner, annual value,
  start date, end date, notice deadline, renewal-window start, lifecycle status,
  auto-renew setting, and approval status.
- An approval queue showing contracts with `approvalStatus === "pending"`.
- A reference-date input. Changing it must recalculate all lifecycle statuses
  and summary values.
- Search by contract name or vendor.
- Lifecycle-status and approval-status filters.
- An action to approve or reject each pending contract.
- A reset action that restores the initial reference date, filters, search,
  and approval decisions.

Approval decisions must update the contract table, approval queue, and summary
without changing the original mock data.

### 3. Decision behavior

- Approve changes the selected contract's approval status to `approved`.
- Reject changes the selected contract's approval status to `rejected`.
- Approved and rejected contracts must no longer appear in the pending approval
  queue.
- Decisions must remain attached to the correct contract when filters or search
  change.
- Repeated decisions on a contract that is no longer pending must not change it.

### 4. Required test IDs

Use these exact IDs:

- `contract-renewal-workbench`
- `as-of-date`
- `contract-search`
- `lifecycle-filter`
- `approval-filter`
- `reset-workbench`
- `renewal-summary`
- `total-contracts`
- `active-contracts`
- `expired-contracts`
- `renewal-window-count`
- `notice-due-count`
- `notice-overdue-count`
- `pending-approvals`
- `total-annual-value`
- `contract-table`
- `contract-row-<contract-id>`
- `approval-queue`
- `approval-row-<contract-id>`
- `approve-contract-<contract-id>`
- `reject-contract-<contract-id>`
- `approval-status-<contract-id>`
- `empty-contracts`

### 5. Implementation constraints

- Implement the UI in `src/App.jsx`.
- Export both named and default `App`.
- Export the named pure function `analyzeContracts`.
- Keep styles inline in the component.
- Use integer cents for monetary calculations and format values as currency
  for display.
- Use the fixed initial reference date `2026-12-04`.
- Include a representative mock dataset with contracts in different lifecycle
  states and approval states.
- Use semantic controls with accessible labels.
