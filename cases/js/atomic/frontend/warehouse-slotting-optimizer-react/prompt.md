# Warehouse Slotting Planner

Build a warehouse slotting planner that assigns products to storage locations using demand, physical dimensions, inventory requirements, and pick-frequency constraints. The planner must optimize assignments globally rather than assigning each product independently.

Implement the application in `src/App.jsx`. Export a named `App` component and a pure function:

- `optimizeSlotting(products, locations)`

## Data contracts

Each product contains:

- `id`: unique product identifier
- `name`
- `sku`
- `demandPerDay`: average daily demand, a positive number
- `pickFrequencyPerDay`: expected daily picking operations, a positive number
- `requiredUnits`: quantity that must fit in the assigned location
- `dimensions`: `{ width, depth, height }` in centimeters

Each storage location contains:

- `id`: unique location identifier
- `name`
- `zone`: storage zone identifier
- `capacityUnits`: maximum number of units the location can hold
- `maxPickFrequencyPerDay`: maximum supported daily pick operations
- `pickDistanceMeters`: distance from the dispatch/picking point
- `dimensions`: `{ width, depth, height }` in centimeters

Products and locations are indivisible for this task: assign each product to at most one location, and each location can hold at most one product.

## Optimization requirements

### 1. Hard constraints

A product may only be assigned to a location when all conditions are satisfied:

- Product width, depth, and height each fit within the corresponding location dimension.
- `requiredUnits` does not exceed `capacityUnits`.
- `pickFrequencyPerDay` does not exceed `maxPickFrequencyPerDay`.
- Neither the product nor location is assigned elsewhere in the same plan.

Do not rotate products or locations.

### 2. Optimization objective

Find a globally valid assignment that:

1. Maximizes the number of assigned products.
2. Among plans assigning the same number of products, minimizes total weighted picking cost.

For each assignment, calculate:

`weightedPickCost = pickFrequencyPerDay * (1 + demandPerDay / 100) * pickDistanceMeters`

The plan's total weighted picking cost is the sum of its assignment costs.

Use deterministic tie-breaking: when two plans have the same assignment count and total cost, choose the plan whose product-to-location assignments are lexicographically smaller by product ID, then location ID.

The function must not mutate its input arrays or records.

### 3. Optimization result

`optimizeSlotting(products, locations)` must return:

- `assignments`: array of assignment records
- `unassigned`: array of product records with a `reason`
- `totalProducts`
- `assignedCount`
- `unassignedCount`
- `totalWeightedPickCost`

Each assignment record must include:

- `productId`
- `productName`
- `sku`
- `locationId`
- `locationName`
- `zone`
- `weightedPickCost`

Each unassigned record must include:

- `productId`
- `productName`
- `reason`

Use these unassigned reason values:

- `NO_LOCATIONS`: no storage locations were supplied
- `NO_COMPATIBLE_LOCATION`: no location satisfies all hard constraints
- `LOCATION_CONTENTION`: compatible locations exist, but they are assigned to other products in the selected optimal plan

Return assignments sorted by product ID and unassigned products sorted by product ID.

Reject malformed input, duplicate product IDs, duplicate location IDs, non-positive dimensions, negative distances, and invalid capacities or frequencies with a descriptive error.

### 4. Dashboard

Provide:

- Product and location inventory counts.
- An optimize action.
- A summary of assigned products, unassigned products, and total weighted picking cost.
- An assignment table showing product, SKU, location, zone, and weighted picking cost.
- An unassigned-products section showing the reason for each unassigned product.
- A location utilization view showing assigned or available state.
- A reset action that restores the initial mock data and clears the previous optimization result.

Use deterministic mock products and storage locations. Include examples that exercise dimensional mismatch, insufficient capacity, pick-frequency limits, and location contention.

Use these exact test IDs:

- `warehouse-slotting-planner`
- `product-count`
- `location-count`
- `optimize-slotting`
- `reset-slotting`
- `slotting-summary`
- `assigned-count`
- `unassigned-count`
- `total-weighted-pick-cost`
- `slotting-results`
- `assignment-row-<product-id>`
- `unassigned-products`
- `unassigned-row-<product-id>`
- `location-utilization`
- `location-row-<location-id>`

### 5. Constraints

- Use only React and browser-native APIs.
- Keep styling in `src/App.jsx`; do not create separate CSS files.
- The optimizer must be deterministic and must not mutate its inputs.
- Do not make network requests or use external optimization services.
- Handle invalid input with a visible error.
- The initial dashboard must not display fabricated optimization results before the user runs the optimizer.
