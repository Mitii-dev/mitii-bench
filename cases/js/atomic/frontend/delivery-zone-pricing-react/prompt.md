# Delivery Zone Pricing Engine

Build a delivery pricing calculator that determines whether a delivery location is serviceable and calculates its delivery fee using polygon zones, distance bands, order value, and surcharges.

## Delivery coordinates

Use a local two-dimensional coordinate system relative to the dispatch hub:

- X represents east/west distance in kilometers.
- Y represents north/south distance in kilometers.
- The dispatch hub is at `(0, 0)`.
- Calculate distance using Euclidean distance: `sqrt(x² + y²)`.

Provide numeric inputs for X, Y, and order value.

## Delivery zones

Use these polygon boundaries. Coordinates are represented as `[x, y]`.

- Central: `[-3,-3], [3,-3], [3,3], [-3,3]` — base fee $25.
- North: `[-5,3], [5,3], [5,10], [-5,10]` — base fee $30.
- South: `[-5,-10], [5,-10], [5,-3], [-5,-3]` — base fee $28.
- East: `[3,-3], [10,-3], [10,3], [3,3]` — base fee $32.
- West: `[-10,-3], [-3,-3], [-3,3], [-10,3]` — base fee $30.

Use point-in-polygon logic to identify the delivery zone. Polygon edges and vertices count as inside. When a point belongs to multiple polygons on a shared boundary, select the first matching zone in this order: Central, North, South, East, West.

Locations outside all polygons are not serviceable.

## Distance bands

Calculate distance from the dispatch hub and apply exactly one distance fee:

| Distance     |  Additional fee |
| ------------ | --------------: |
| 0–2 km       |              $0 |
| Over 2–5 km  |             $15 |
| Over 5–8 km  |             $30 |
| Over 8–10 km |             $50 |
| Over 10 km   | Not serviceable |

A distance of exactly 10 km is serviceable.

## Order-value discounts

Apply the discount to the zone base fee only:

- Order value below $500: no discount.
- Order value from $500 to below $1,000: $5 discount.
- Order value of $1,000 or more: waive the entire zone base fee.

The discount must never make the delivery fee negative.

## Surcharges

Provide independent checkboxes:

- Peak-hour surcharge: $12.
- Heavy-order surcharge: $20.

Both surcharges can apply simultaneously.

## Final calculation

Calculate:

`Total = Zone base fee + Distance fee - Order discount + Peak surcharge + Heavy-order surcharge`

The total must never be negative.

If a location is outside all polygons or its distance exceeds 10 km, display an unavailable result instead of a delivery price.

## Interface requirements

- Show the selected delivery zone.
- Show the calculated distance and distance band.
- Show each fee component separately.
- Show the final delivery fee.
- Show a clear unavailable message for unserviceable locations.
- Recalculate immediately when any input or surcharge changes.
- Validate empty coordinates, non-numeric values, and negative order values.
- Use accessible labels for all inputs and controls.
- Keep the implementation local and deterministic; do not use external APIs.

## Implementation

Implement the application in `src/App.jsx` using React. Keep styling in the component; do not create a separate CSS file.
