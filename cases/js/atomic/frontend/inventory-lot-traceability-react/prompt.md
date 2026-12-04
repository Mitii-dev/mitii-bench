# Inventory Lot Traceability

Build a React dashboard that tracks inventory by lot, supplier, expiry date, and stock movement history. Include a recall lookup that identifies affected lots and their current stock.

Implement the application in `src/App.jsx`. Export a named `App` component and these pure functions:

- `getLotStatus(lot, now)`
- `getLotMovementHistory(movements, lotId)`
- `lookupRecall(lots, query)`

## Functional requirements

### 1. Lot records

Each inventory lot must contain:

- `id`
- `productName`
- `sku`
- `supplier`
- `supplierId`
- `receivedAt`
- `expiryDate`
- `quantityReceived`
- `quantityAvailable`
- `recallStatus`

Use deterministic mock records with multiple products, suppliers, expiry dates, and recall states.

### 2. Lot status

`getLotStatus(lot, now)` must return one of:

- `RECALLED` when the lot is recalled
- `EXPIRED` when the expiry date is before or equal to `now`
- `LOW_STOCK` when available quantity is greater than zero and at most 20% of received quantity
- `IN_STOCK` when available quantity is above the low-stock threshold
- `DEPLETED` when available quantity is zero

Apply this precedence: recalled, expired, depleted, low stock, in stock.

The function must not mutate the lot.

### 3. Stock movement history

Each movement must contain:

- `id`
- `lotId`
- `type` (`RECEIVED`, `PICKED`, `ADJUSTED`, or `TRANSFERRED`)
- `quantity` (positive integer)
- `occurredAt`
- `reference`
- `note`

`getLotMovementHistory(movements, lotId)` must return only movements for the requested lot, sorted chronologically from oldest to newest. It must not mutate the supplied array.

### 4. Recall lookup

`lookupRecall(lots, query)` must perform a case-insensitive partial match against lot ID, product name, SKU, supplier name, and supplier ID.

Return all matching lots, including non-recalled lots, so users can identify the complete affected inventory scope. Do not mutate the supplied records.

### 5. Dashboard interactions

Provide:

- A lot list showing product, SKU, lot ID, supplier, received quantity, available quantity, expiry date, and status.
- Search/filter by lot, product, SKU, supplier, or supplier ID.
- A selected-lot detail view.
- A chronological movement history for the selected lot.
- A recall lookup input and results showing matching lots and recall status.
- A current-time control to inspect expiry status at a chosen timestamp.
- Clear/reset behavior for search and recall lookup.

Use these exact test IDs:

- `inventory-lot-traceability`
- `lot-search`
- `current-time`
- `lot-list`
- `lot-row-<lot-id>`
- `lot-status-<lot-id>`
- `lot-count`
- `selected-lot-details`
- `movement-history`
- `movement-row-<movement-id>`
- `recall-query`
- `recall-lookup`
- `recall-lookup-results`
- `recall-result-<lot-id>`
- `clear-recall`
- `clear-search`

### 6. Validation and constraints

- Display a visible error for an invalid current-time value.
- Empty search queries must show all lots.
- An empty recall query must not return every lot; show a prompt to enter a search term.
- Keep all data local and deterministic.
- Use only React and browser-native APIs.
- Keep styling in `src/App.jsx`; do not create separate CSS files.
- Do not make network requests or connect to a real inventory system.
