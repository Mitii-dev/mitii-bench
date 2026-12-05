# Distributed Trace Correlation

Build a distributed trace inspector in `src/App.jsx`.

## Objective

Allow users to paste structured JSONL trace records, identify individual traces, correlate records using trace and span identifiers, and visualize the request flow across services.

## Input format

Accept one JSON object per line. Each record represents one span and uses this structure:

{
"timestamp": "2026-11-29T10:00:00.000Z",
"trace_id": "trace-001",
"span_id": "span-001",
"parent_span_id": null,
"service_name": "api-gateway",
"name": "GET /orders",
"duration_ms": 120,
"level": "INFO",
"message": "Request received"
}

Required fields:

- `timestamp`: valid ISO-8601 date string.
- `trace_id`: non-empty string.
- `span_id`: non-empty string.
- `service_name`: non-empty string.
- `name`: non-empty span operation name.
- `duration_ms`: finite non-negative number.
- `level`: non-empty string.
- `message`: non-empty string.

`parent_span_id` is optional and may be `null`.

## Trace correlation

- Parse JSONL input and report malformed records with their line numbers.
- Reject records with missing or invalid required fields.
- A span ID must be unique within its trace. The same span ID may exist in different traces.
- Group valid records by `trace_id`.
- Display each trace's trace ID, span count, participating services, and total duration.
- Sort traces by their earliest timestamp, newest first.
- Selecting a trace must display only its records and flow.

## Request-flow visualization

- Build a parent-child hierarchy using `parent_span_id` within the selected trace.
- Render root spans first, followed by their descendants.
- Display each span's operation name, service, span ID, duration, timestamp, level, and message.
- Indicate parent-child relationships through indentation and a visible connector or relationship label.
- Display spans with missing parents in an `Unlinked spans` section rather than dropping them.
- Handle multiple root spans.
- Sort siblings by timestamp, oldest first.
- Do not crash on cyclic parent references. Report cyclic or unresolvable relationships as unlinked spans.

## Correlated logs

- Display the selected trace's records in timestamp order.
- Provide a text filter that searches service name, operation name, span ID, level, and message.
- Filtering must not change the underlying trace hierarchy.
- Show an empty state when no records match.

## Sample data

Provide a usable sample dataset with at least:

- Two distinct traces.
- Three or more services.
- A root span and multiple child spans.
- A multi-level parent-child relationship.
- Different log levels.

## Required test IDs

- `distributed-trace-inspector`
- `trace-input`
- `load-sample`
- `analyze-traces`
- `parse-error`
- `trace-list`
- `trace-count`
- `trace-flow`
- `trace-flow-node`
- `unlinked-spans`
- `correlated-logs`
- `log-filter`
- `log-entry`
- `selected-trace-id`

## Implementation constraints

- Implement the complete feature in `src/App.jsx`.
- Use React state for input, parsed traces, selection, and filtering.
- Keep the implementation entirely client-side.
- Do not add a backend, telemetry SDK, external visualization library, or separate CSS file.
