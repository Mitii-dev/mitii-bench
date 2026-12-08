# Multi-Stop Route Optimization

Build a route optimizer that finds the minimum-distance feasible visit order for a fixed set of delivery stops.

## Optimization requirements

1. The route must always begin at the fixed `Depot`.
2. Every delivery stop must be visited exactly once.
3. Each stop has a delivery demand, service duration, and time window.
4. The sum of delivery demands must not exceed the vehicle capacity.
5. A stop must be serviced within its inclusive time window.
6. If a vehicle arrives before a stop's opening time, it must wait.
7. A stop cannot be serviced after its closing time.
8. Travel time is twice the Manhattan distance between locations.
9. Minimize total Manhattan travel distance.
10. Do not include a return-to-depot leg.
11. When multiple routes have equal distance, select the lexicographically smallest stop-ID sequence.
12. If capacity is insufficient or no time-window-feasible route exists, display an appropriate error instead of a partial route.

## Reference data

The departure location is `Depot`, with coordinates `(0, 0)`.

The initial departure time is `08:00`.

All coordinates, demand, service durations, and time windows are fixed:

| Stop | Coordinates | Demand | Service minutes | Window start | Window end |
| ---- | ----------- | -----: | --------------: | ------------ | ---------- |
| A    | (2, 1)      |      3 |               4 | 08:10        | 08:35      |
| B    | (5, 2)      |      4 |               4 | 08:20        | 08:50      |
| C    | (6, 6)      |      2 |               4 | 08:35        | 09:10      |
| D    | (1, 5)      |      5 |               4 | 08:15        | 08:45      |
| E    | (3, 4)      |      3 |               4 | 08:25        | 08:55      |

Initial vehicle capacity: 18 units.

## Interface requirements

- Display the fixed start location.
- Display all delivery stops and their constraints.
- Allow the user to change vehicle capacity.
- Allow the user to change departure time.
- Provide an Optimize Route action.
- Display the optimized stop sequence.
- Display each stop's arrival time, service start time, and waiting time.
- Display total distance and total demand.
- Display a clear error when no feasible route exists.

## Required data-testid values

- `route-optimizer`
- `fixed-start`
- `stop-list`
- `stop-item`
- `capacity-limit`
- `departure-time`
- `optimize-route`
- `route-result`
- `route-stops`
- `route-stop`
- `route-distance`
- `capacity-used`
- `route-error`

## Implementation constraints

- Implement in `src/App.jsx`.
- Use React state and local computation only.
- Do not use external routing APIs or mapping services.
- Use an exact search algorithm suitable for the supplied small dataset.
- The result must be deterministic.
- Keep styling inline in the component.
