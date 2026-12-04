# Accounts Receivable Aging Dashboard

Build an Accounts Receivable Aging Dashboard in `src/App.jsx`.

The dashboard must calculate outstanding invoice balances after
accounting for partial payments, classify outstanding balances into
aging buckets, and allow users to filter invoices.

## Data contract

Use these record shapes:

- Invoice:
  `{ id, customer, invoiceDate, dueDate, amountCents }`
- Payment:
  `{ id, invoiceId, paymentDate, amountCents }`

All monetary values are integer cents. Dates use the ISO `YYYY-MM-DD`
format.

Multiple payments may apply to one invoice. Aggregate all payments
for each invoice before calculating its outstanding balance.

## Aging rules

Calculate aging using `dueDate` and a supplied `asOfDate`.

- `CURRENT`: due date is on or after the as-of date.
- `DAYS_1_30`: 1 through 30 days overdue.
- `DAYS_31_60`: 31 through 60 days overdue.
- `DAYS_61_90`: 61 through 90 days overdue.
- `DAYS_OVER_90`: more than 90 days overdue.
- `PAID`: outstanding balance is zero. This status takes precedence
  over aging buckets.

Use calendar-day differences, not elapsed hours. Treat dates as UTC
calendar dates to avoid timezone-dependent results.

The outstanding balance is:

`max(invoice amount - total payments, 0)`

Do not allow an invoice to have a negative outstanding balance.
Keep the original invoice amount and total payment amount available
in the result.

A fully paid invoice must have status `PAID` regardless of its due
date. Only invoices with a positive outstanding balance contribute
to aging bucket totals.

## Required functionality

1. Display total invoiced amount, total payments, and total outstanding.
2. Display outstanding balances in five aging buckets:
   Current, 1–30, 31–60, 61–90, and over 90 days.
3. Allow the user to change the as-of date and recalculate aging.
4. Display invoice-level amounts, payments, outstanding balances,
   days overdue, customer, and aging status.
5. Filter invoices by customer name or invoice ID.
6. Filter by aging status.
7. Provide an outstanding-only filter that excludes fully paid invoices.
8. Show a clear empty state when no invoices match the filters.
9. Provide a reset action that restores the initial date and filters.

## Required export

Export:

- `App`
- `calculateReceivablesAging(invoices, payments, asOfDate)`

The calculation function must be pure and must not mutate its inputs.

Return:

- `asOfDate`
- `invoices`
- `summary`

Each invoice result must include:

- `id`
- `customer`
- `invoiceDate`
- `dueDate`
- `amountCents`
- `paidCents`
- `outstandingCents`
- `daysOverdue`
- `status`

For invoices that are not overdue, `daysOverdue` must be zero.
For paid invoices, `status` must be `PAID`.

The summary must include:

- `invoiceCount`
- `paidCount`
- `outstandingCount`
- `totalInvoicedCents`
- `totalPaidCents`
- `totalOutstandingCents`
- `currentCents`
- `days1To30Cents`
- `days31To60Cents`
- `days61To90Cents`
- `over90DaysCents`

## Validation

Reject invalid inputs with descriptive errors:

- `invoices` and `payments` must be arrays.
- `asOfDate` must be a valid ISO calendar date.
- Invoice IDs and payment IDs must be non-empty and unique.
- Invoice customer names must be non-empty.
- Invoice and payment dates must be valid ISO calendar dates.
- Invoice due date must not precede its invoice date.
- Invoice amounts must be positive integer cents.
- Payment amounts must be positive integer cents.
- Each payment must reference an existing invoice.
- Payment dates must not precede the associated invoice date.

Do not mutate input arrays or records.

## UI contract

Use these exact `data-testid` values:

- `accounts-receivable-dashboard`
- `as-of-date`
- `customer-search`
- `aging-status-filter`
- `outstanding-only-filter`
- `reset-filters`
- `aging-buckets`
- `bucket-current`
- `bucket-1-30`
- `bucket-31-60`
- `bucket-61-90`
- `bucket-over-90`
- `invoice-count`
- `paid-count`
- `outstanding-count`
- `total-invoiced`
- `total-paid`
- `outstanding-total`
- `invoice-table`
- `invoice-row-<invoice-id>`
- `invoice-status-<invoice-id>`
- `invoice-paid-<invoice-id>`
- `invoice-outstanding-<invoice-id>`
- `empty-invoices`

The status filter must include `ALL`, `PAID`, `CURRENT`, `DAYS_1_30`,
`DAYS_31_60`, `DAYS_61_90`, and `DAYS_OVER_90`.

The outstanding-only filter must be a checkbox.

Format currency using two fractional digits. Keep monetary calculations
in integer cents.

Implement the UI in `src/App.jsx` using React and inline styles.
Do not add a separate CSS file.
