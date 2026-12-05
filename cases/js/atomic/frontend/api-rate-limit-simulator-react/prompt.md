# API Rate Limit Simulator

Build a React application that simulates and compares fixed-window, sliding-window, and token-bucket rate-limiting algorithms under configurable request traffic.

Implement the application in `src/App.jsx`.

## Traffic configuration

Provide controls for:

- Total number of incoming requests.
- Time interval between consecutive requests, in milliseconds.
- Rate limit: maximum accepted requests per window.
- Window duration, in milliseconds.
- Token-bucket capacity.
- Token refill rate, in tokens per second.

Validate numeric inputs and prevent invalid or non-positive configuration values.

Generate deterministic request traffic. The first request occurs at timestamp 0, and each subsequent request occurs at the configured interval.

## Rate-limiting algorithms

Simulate all three algorithms against the same generated request sequence.

### Fixed window

- Divide time into fixed windows anchored at timestamp 0.
- Each window has the configured duration.
- Allow up to the configured rate limit in each window.
- Reset the accepted-request count when a new window begins.
- Reject requests exceeding the current window limit.

### Sliding window

- Use a rolling window with the configured duration.
- Count accepted requests whose timestamps are within the current rolling window.
- Remove accepted requests that fall outside the rolling window.
- Allow a request when the remaining accepted-request count is below the configured rate limit.
- Reject requests when the rolling limit has been reached.

### Token bucket

- Initialize the bucket with its configured capacity.
- Refill tokens according to elapsed time and the configured refill rate.
- Never allow tokens to exceed bucket capacity.
- Consume one token for each accepted request.
- Reject a request when fewer than one token is available.

## Results and comparison

Display an independent results panel for each algorithm.

Each panel must show:

- Total requests.
- Accepted requests.
- Rejected requests.
- Acceptance percentage.
- A request-by-request result list.
- Each request's timestamp and accepted/rejected status.
- A meaningful reason for rejected requests.

Use consistent visual distinctions for accepted and rejected requests.

## Interactions

- Simulate traffic using the current configuration.
- Update all three algorithm results when configuration changes and simulation is run again.
- Reset configuration to its initial values and clear simulation results.
- Display a helpful initial state before simulation.
- Prevent invalid input values from producing misleading simulation results.

## Required test IDs

- `api-rate-limit-simulator`
- `request-count`
- `request-interval`
- `rate-limit`
- `window-duration`
- `bucket-capacity`
- `refill-rate`
- `simulate-button`
- `reset-button`
- `simulation-results`
- `fixed-window-results`
- `sliding-window-results`
- `token-bucket-results`
- `accepted-count`
- `rejected-count`
- `acceptance-rate`
- `request-results`
- `simulation-empty-state`

## Required exports

Export the following named members from `src/App.jsx`:

- `App`
- `simulateRateLimits(config)`

The `simulateRateLimits` function must return an object containing:

- `fixedWindow`
- `slidingWindow`
- `tokenBucket`

Each algorithm result must contain:

- `requests`: an array of request results.
- `totalRequests`
- `accepted`
- `rejected`
- `acceptanceRate`

Each request result must contain:

- `id`
- `timestamp`
- `allowed`
- `reason`

The function must be deterministic, must not mutate its input, and must simulate all algorithms against the same request timestamps.

## Implementation constraints

- Use React with JavaScript.
- Implement UI and styling in `src/App.jsx`.
- Do not add external dependencies.
- Do not make network requests.
- Keep the simulation logic independent of React component state.
