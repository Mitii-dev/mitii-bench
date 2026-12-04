# Observability Console

Build a responsive operations dashboard in `src/App.jsx` for inspecting application health and responding to operational issues. All data and actions must work locally with deterministic sample data; do not call external APIs or require credentials.

## 1. Structured log search

Create a searchable log viewer with:

- A text search that matches log message, service, trace ID, and log ID.
- Severity filtering for All, Debug, Info, Warn, and Error.
- Service filtering with an All option.
- A visible result count and an empty state when no records match.
- Log rows showing timestamp, severity, service, and message.
- Selecting a log displays its structured details, including trace ID and metadata when available.

Use `data-testid="log-search"` for the search input and `data-testid="log-results"` for the result list.

## 2. Distributed trace waterfall

Display a list of sample traces. Selecting a trace must update its detail view.

The selected trace must show its trace ID, operation, total duration, status, and a waterfall of spans. Each span must show its operation name, service, duration, and relative start position. Use a visual bar whose horizontal position and width represent the span's start time and duration relative to the trace duration.

Use `data-testid="trace-waterfall"` for the waterfall and `data-testid="trace-select"` for the trace selector.

## 3. Performance metrics

Show sample time-series metrics for request throughput, error rate, and latency. Include clearly labeled current values and a visual representation of their recent values. Allow the user to switch the selected metric.

Use `data-testid="performance-metrics"` for this section and `data-testid="metric-selector"` for the metric selector.

## 4. Long-task and layout-shift monitoring

Show browser performance observations for:

- Long tasks, with duration in milliseconds and a clear indication when duration exceeds 50 ms.
- Layout shifts, with their CLS contribution and a clear indication when the contribution is above 0.1.

Include controls to simulate a new long-task observation and a new layout-shift observation. New observations must appear in the relevant list and update the displayed counts and warning state.

Use `data-testid="web-vitals-monitor"` for this section, `data-testid="long-task-list"` for long tasks, and `data-testid="layout-shift-list"` for layout shifts.

## 5. SLO and error budget

Display an availability SLO with:

- A stated target and measurement window.
- Current measured availability.
- Error-budget consumption and remaining budget.
- A visual progress indicator and a status that distinguishes healthy budget from an exhausted or critically low budget.

The displayed remaining budget must not be negative. Use `data-testid="slo-error-budget"` for this section and `data-testid="error-budget-remaining"` for the remaining budget value.

## 6. Alerts

Display sample alerts with severity, title, affected service, timestamp, and status. Allow an active alert to be acknowledged and an acknowledged alert to be resolved. Resolved alerts must no longer offer active actions.

Use `data-testid="alerts-panel"` for this section and `data-testid="alert-list"` for the list.

## 7. Incident timeline

Display an incident with an incident ID, title, severity, status, and chronological timeline entries. Allow an operator to add a non-empty timeline note. Allow an active incident to be resolved; resolving it must update its status and add a timeline entry.

Use `data-testid="incident-timeline"` for this section, `data-testid="incident-note"` for the note input, and `data-testid="add-incident-note"` for the add-note action.

## General requirements

- Implement the dashboard in `src/App.jsx`.
- Use semantic controls with accessible labels.
- Every filter and action must update the displayed UI.
- Show useful empty and validation states.
- Keep all sample data deterministic; do not depend on the current time or external services.
- Keep the interface usable at desktop and mobile widths.
