# Public Transit Itinerary Builder

Build a public transit itinerary comparison interface using fixed sample data. Users must be able to compare itineraries by arrival time, number of transfers, and walking distance.

## Requirements

1. Display multiple sample transit itineraries.
2. Each itinerary consists of ordered travel legs.
3. Support the following leg types:
   - Bus
   - Metro
   - Walk
4. Each leg has a duration in minutes.
5. Transit legs have a service identifier.
6. Walking legs have a walking distance in kilometers.
7. Calculate each itinerary's arrival time from its departure time and total leg duration.
8. Calculate total walking distance by summing walking-leg distances.
9. Calculate transfers by counting changes between consecutive transit service identifiers. Walking legs do not independently count as transfers.
10. Allow users to compare itineraries using one of three priorities:
    - Earliest arrival
    - Fewest transfers
    - Least walking distance
11. Sort itineraries according to the selected priority.
12. Highlight the highest-ranked itinerary.
13. Display the individual travel legs for each itinerary.

## Sample data

All itineraries depart at 08:00.

### Itinerary 1: Blue Express

- Bus B12: 14 minutes
- Walk: 0.30 km, 5 minutes
- Metro M1: 20 minutes

### Itinerary 2: Direct Bus

- Bus X5: 52 minutes
- Walk: 0.10 km, 2 minutes

### Itinerary 3: Metro Link

- Metro M2: 18 minutes
- Walk: 0.45 km, 8 minutes
- Metro M1: 20 minutes

### Itinerary 4: Cross-town Local

- Bus C4: 20 minutes
- Walk: 0.15 km, 3 minutes
- Bus C7: 28 minutes

## Comparison behavior

- Calculate metrics from the sample itinerary legs rather than hardcoding displayed totals.
- Earliest arrival sorts by arrival time, then transfers, then walking distance.
- Fewest transfers sorts by transfers, then arrival time, then walking distance.
- Least walking sorts by walking distance, then arrival time, then transfers.
- Resolve any remaining ties alphabetically by itinerary ID.
- Changing the comparison priority must immediately reorder the itineraries.
- The first itinerary in the sorted result must be identified as the recommended itinerary.
- All itineraries must remain visible after sorting.
- The departure time is fixed at 08:00.

## Expected sample metrics

| Itinerary        | Arrival | Transfers | Walking distance |
| ---------------- | ------- | --------: | ---------------: |
| Blue Express     | 08:39   |         1 |          0.30 km |
| Direct Bus       | 08:54   |         0 |          0.10 km |
| Metro Link       | 08:46   |         1 |          0.45 km |
| Cross-town Local | 08:51   |         1 |          0.15 km |

## Interface

Include:

- A comparison-priority selector.
- A visible departure time.
- A list of itinerary cards.
- A recommended itinerary indicator.
- Each itinerary's arrival time, transfer count, and walking distance.
- A breakdown of the itinerary's travel legs.

## Required data-testid values

- `transit-comparator`
- `departure-time`
- `comparison-priority`
- `itinerary-list`
- `itinerary-card`
- `itinerary-name`
- `recommended-itinerary`
- `arrival-time`
- `transfer-count`
- `walking-distance`
- `itinerary-legs`

## Implementation

Implement the application in `src/App.jsx`.

Use React state and local sample data only. Do not use external transit APIs, mapping services, or additional packages. Keep styling inline in the component.
