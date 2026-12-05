# Purchase Order Three-Way Matching

Build a Purchase Order Three-Way Matching console in `src/App.jsx`.

The application must reconcile purchase order lines against goods receipt
lines and supplier invoice lines. It must identify quantity and unit-price
variances and make the reconciliation results easy to inspect.

## Data contract

Use these record shapes:

- Purchase order:
  `{ id, supplier, lines }`
- Purchase order line:
  `{ id, sku, description, orderedQty, unitPriceCents }`
- Goods receipt:
  `{ id, purchaseOrderId, receivedAt, lines }`
- Goods receipt line:
  `{ purchaseOrderLineId, sku, quantity }`
- Supplier invoice:
  `{ id, purchaseOrderId, invoiceDate, lines }`
- Supplier invoice line:
  `{ purchaseOrderLineId, sku, quantity, unitPriceCents }`

A receipt or invoice may contain multiple lines for the same purchase
order line across different documents. Aggregate quantities across all
matching documents before comparing them.

Match records using the purchase order ID, purchase order line ID, and
SKU. Do not match lines belonging to another purchase order or a
different SKU.

## Reconciliation rules

For every purchase order line, calculate:

- Ordered quantity.
- Total received quantity.
- Total invoiced quantity.
- Purchase order unit price.
- Invoice unit price.
- Ordered amount, received amount, and invoiced amount.

Use integer cents for all monetary calculations.

A line has a quantity variance when either:

- Total received quantity differs from ordered quantity, or
- Total invoiced quantity differs from total received quantity.

A line has a price variance when its invoice unit price differs from
the purchase order unit price.

Assign exactly one status using these rules:

- `MISSING_BOTH`: no matching receipt and no matching invoice.
- `MISSING_RECEIPT`: no matching receipt, but an invoice exists.
- `MISSING_INVOICE`: a receipt exists, but no matching invoice exists.
- `BOTH_VARIANCES`: both quantity and price variances exist.
- `QUANTITY_VARIANCE`: only a quantity variance exists.
- `PRICE_VARIANCE`: only a price variance exists.
- `MATCHED`: quantities and unit prices reconcile.

For a line with multiple invoice records, calculate the invoice quantity
as the sum of all invoice quantities. The invoice unit price must be
consistent across those records; if invoice records for the same line
have different unit prices, flag a price variance.

A missing receipt or invoice must not be reported as a successful match.

## Required functionality

1. Display purchase orders and their supplier information.
2. Select a purchase order and reconcile all its lines.
3. Aggregate receipt and invoice quantities across documents.
4. Display line-level reconciliation results and statuses.
5. Show quantity and price variance indicators.
6. Provide summary counts for matched, quantity variance, price variance,
   missing receipt, missing invoice, and missing both.
7. Show unmatched or discrepant lines separately so they can be reviewed.
8. Allow filtering by reconciliation status.
9. Provide a reset action that restores the initial selection and filter.

## Required exports

Export the following from `src/App.jsx`:

- `App`
- `reconcilePurchaseOrder(purchaseOrder, receipts, invoices)`

`reconcilePurchaseOrder` must be a pure function. It must not mutate
its arguments.

Return an object with:

- `purchaseOrderId`
- `lines`
- `summary`

Each result line must include:

- `purchaseOrderLineId`
- `sku`
- `description`
- `orderedQty`
- `receivedQty`
- `invoicedQty`
- `unitPriceCents`
- `invoiceUnitPriceCents`
- `orderedAmountCents`
- `receivedAmountCents`
- `invoicedAmountCents`
- `quantityVariance`
- `priceVariance`
- `status`

The `summary` must include:

- `totalLines`
- `matched`
- `quantityVariance`
- `priceVariance`
- `bothVariances`
- `missingReceipt`
- `missingInvoice`
- `missingBoth`
- `totalOrderedAmountCents`
- `totalReceivedAmountCents`
- `totalInvoicedAmountCents`

For missing receipt or invoice data, use zero for its quantity and amount.
Use `null` for `invoiceUnitPriceCents` when no invoice line exists.

## Validation

Reject invalid inputs with descriptive errors:

- Purchase order must be an object with a non-empty ID and a lines array.
- Purchase order line IDs and SKUs must be non-empty and unique within
  the purchase order.
- Quantities must be finite, positive numbers.
- Unit prices must be non-negative integer cents.
- Receipt and invoice collections must be arrays.
- Receipt and invoice document IDs must be non-empty.
- Receipt and invoice lines must reference a purchase order line and
  provide a non-empty SKU.
- Receipt and invoice quantities must be finite, positive numbers.
- Invoice unit prices must be non-negative integer cents.
- A receipt or invoice for another purchase order must not contribute
  to the selected purchase order's totals.

## UI contract

Use these exact `data-testid` values:

- `three-way-match-console`
- `purchase-order-select`
- `selected-purchase-order`
- `reconcile-button`
- `reset-button`
- `status-filter`
- `match-results`
- `match-summary`
- `variance-summary`
- `matched-count`
- `quantity-variance-count`
- `price-variance-count`
- `missing-receipt-count`
- `missing-invoice-count`
- `missing-both-count`
- `match-row-<purchase-order-line-id>`
- `line-status-<purchase-order-line-id>`
- `unmatched-lines`
- `unmatched-row-<purchase-order-line-id>`
- `total-ordered-amount`
- `total-received-amount`
- `total-invoiced-amount`
- `empty-results`

The status filter must include an option for all statuses and each
reconciliation status.

Render currency values from cents as decimal currency values with two
fractional digits. Render the status values in a readable format.

Keep the implementation in `src/App.jsx`. Use React and inline styles;
do not add a separate CSS file.
