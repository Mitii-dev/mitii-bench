# Security Event Investigation Console

Build a Security Event Investigation Console that allows an analyst to filter authentication and access events, correlate related sessions, and inspect an incident timeline.

## Functional requirements

### 1. Event explorer

- Display a table or list of security events.
- Each event must show its timestamp, event type, user, source IP, session ID, outcome, and severity.
- Support filtering by:
  - Event type: All, Login, Logout, Access.
  - Outcome: All, Success, Failure.
  - Severity: All, Low, Medium, High, Critical.
  - Free-text search across event ID, user, source IP, session ID, and resource.
- Filters must work together.
- Provide a way to clear all filters.
- Display the number of events matching the active filters.
- Display a useful empty state when no events match.

### 2. Session correlation

- Allow an analyst to select an event.
- Show the selected event's session details.
- Display all events sharing the selected event's session ID.
- Show the number of events in the correlated session.
- Keep session correlation consistent with the complete dataset, independent of the active event filters.

### 3. Incident timeline

- Display all events for the selected session in chronological order.
- Show each event's timestamp, type, outcome, severity, and description.
- Clearly distinguish successful and failed events.
- Show an empty-state message until an event is selected.

### 4. Reset behavior

- Clear all filters.
- Clear the selected event and session correlation.
- Restore the complete event list.

## Data and behavior

Use a deterministic local dataset containing at least 10 events and at least 3 distinct session IDs.

The dataset must include:

- Successful and failed authentication events.
- Login and logout events.
- Resource access events.
- Multiple events belonging to the same session.
- Different severity levels.
- At least one session containing both successful and failed events.

Do not fetch external data or use random event generation.

## Required test IDs

- `security-investigation-console` — main application.
- `event-search` — free-text search.
- `event-type-filter` — event type filter.
- `event-outcome-filter` — outcome filter.
- `event-severity-filter` — severity filter.
- `clear-filters` — clear filters action.
- `event-count` — filtered event count.
- `event-list` — event list container.
- `event-row-<event-id>` — individual event selection control.
- `session-details` — selected session information.
- `correlated-event-count` — correlated session event count.
- `incident-timeline` — chronological timeline.
- `reset-investigation` — reset action.

## Implementation

Implement the application in `src/App.jsx`.

Export the React component as a named `App` export.

Also export these pure functions:

- `filterEvents(events, filters)` — returns events matching all active filters.
- `getCorrelatedEvents(events, sessionId)` — returns all events with the specified session ID, sorted chronologically.

Use accessible labels for all form controls and buttons. Keep styling in the React component; do not create separate CSS files.
