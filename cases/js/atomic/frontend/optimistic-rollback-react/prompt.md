# Optimistic Mutation Recovery

Build an Issue Tracker in `src/App.jsx` that applies optimistic status updates, reconciles server responses, and safely recovers from server errors and conflicts.

## Initial data

Render these tickets:

| ID  | Title             | Initial status | Revision |
| --- | ----------------- | -------------- | -------- |
| 1   | Update onboarding | Open           | 1        |
| 2   | Review audit log  | In Progress    | 3        |
| 3   | Prepare release   | Closed         | 2        |

Each ticket has an ID, title, status, and revision.

## Mutation behavior

Each ticket must have an action that changes its status:

- Open → Closed
- In Progress → Closed
- Closed → Open

When a user changes a ticket status:

1. Immediately display the requested status in the UI, before the server responds.
2. Mark that ticket as pending.
3. Send the mutation to the simulated server.
4. Reconcile the ticket when the server responds.

The simulated server responds after 250 milliseconds.

Only one mutation may be in flight for a given ticket. Disable that ticket's mutation action while its request is pending. Mutations on different tickets may proceed independently.

## Server outcomes

Provide a selector that controls the outcome of the next mutation. After a mutation starts, reset the selector to `success`.

### Success

- Accept the requested status.
- Update the ticket with the server response.
- Increment the ticket revision by one.
- Clear its pending state.
- Display a success message.

### Error

- Restore the ticket to its exact pre-mutation status and revision.
- Clear its pending state.
- Display an error message.
- Do not affect other tickets or their pending mutations.

### Conflict

The server rejects the requested update and returns an authoritative ticket snapshot. Replace the optimistic ticket with this snapshot.

Use these deterministic server snapshots:

| Ticket ID | Authoritative status | Revision |
| --------- | -------------------- | -------- |
| 1         | In Progress          | 4        |
| 2         | Open                 | 5        |
| 3         | In Progress          | 3        |

- Clear the ticket's pending state.
- Display a conflict message explaining that server state was restored.
- Do not keep the optimistic status after a conflict.

## Mutation safety

- Do not allow duplicate mutations for the same ticket while it is pending.
- A failed mutation must not leave the ticket in its optimistic state.
- A response for one ticket must not overwrite another ticket's state.
- A completed request must clear its pending state.
- Clear outstanding timers or asynchronous work when the component unmounts.
- Do not update React state after unmount.

## Required UI

Include:

- A list of tickets showing title, status, and revision.
- A status-change action for each ticket.
- A selector for the next server outcome: Success, Error, Conflict.
- A visible pending indicator for the ticket being updated.
- A live mutation status message.

Use these exact test IDs:

- `ticket-list`
- `ticket-card-{id}`
- `ticket-status-{id}`
- `ticket-revision-{id}`
- `ticket-action-{id}`
- `ticket-pending-{id}`
- `mutation-outcome`
- `mutation-status`

The outcome selector must have these values:

- `success`
- `error`
- `conflict`

## Accessibility and constraints

- Use semantic buttons, labels, and select controls.
- Expose mutation feedback through a live region.
- Keep styling inside `src/App.jsx`.
- Do not use external state-management or data-fetching libraries.
- Implement the application in `src/App.jsx`.
