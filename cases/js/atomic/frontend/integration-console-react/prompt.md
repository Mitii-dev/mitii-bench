# Build an Integration Console

Build an integration management console in `src/App.jsx`. The application must simulate integration operations locally; it must not depend on a real third-party service or require network access.

## 1. Integration configuration and credentials

Provide a configuration panel with:

- Integration name.
- Base API URL.
- API key.
- Connection status: `Not configured`, `Connected`, or `Error`.
- Save and test connection actions.

Validation:

- Integration name is required.
- Base API URL must be a valid HTTP or HTTPS URL.
- API key is required.
- Invalid configuration must not be marked Connected.
- Mask the API key in the normal display state. Provide an explicit control to reveal or hide it.
- Allow the user to update and save configuration.

## 2. API request tester

Provide an API request tester with:

- HTTP method selection: GET, POST, PUT, DELETE.
- Endpoint/path input.
- JSON request body for methods that support a body.
- Send request action.
- Response status, response body, and request duration.
- Loading, success, and error states.

The request tester must use a deterministic local mock response. Reject malformed JSON and paths that are not relative API paths. Do not send real network requests.

## 3. Webhook subscriptions

Allow users to:

- Add a webhook endpoint URL.
- Select one or more event types.
- Subscribe and unsubscribe endpoints.
- View endpoint URL, subscribed event types, and subscription status.
- Validate that a webhook URL is valid HTTP or HTTPS and at least one event type is selected.
- Prevent duplicate subscriptions to the same normalized URL.

Provide these event types:

- `customer.created`
- `customer.updated`
- `order.created`
- `order.updated`
- `invoice.paid`

## 4. Event replay

Display a list of webhook events with:

- Event ID.
- Event type.
- Creation time or readable relative label.
- Delivery status.
- Attempt count.
- Replay action for failed events.

Replay behavior:

- Only failed events can be replayed.
- Prevent a second replay while an event is processing.
- Each replay increments the attempt count exactly once.
- Do not replay an event that has already succeeded.
- Limit replay attempts to three per event.
- Show a clear success or failure result after replay.
- A failed event with a permanent failure flag must remain failed after replay.
- Disable replay when the attempt limit is reached.

## 5. Field mapping

Provide a field-mapping editor with:

- Source field.
- Destination field.
- Add mapping action.
- Remove mapping action.
- At least three initial example mappings.
- Validation that both fields are non-empty.
- Prevent duplicate source-to-destination pairs.
- Display mapping rows in the UI.

## 6. Sync status

Display:

- Current sync state: `Idle`, `Syncing`, `Success`, or `Failed`.
- Last sync result or message.
- Last sync time or a clear not-yet-synced state.
- A sync action that is disabled while syncing.

A sync must not start unless the integration is Connected. Simulate the sync locally. Prevent concurrent sync runs and display a result when the operation completes.

## Required test IDs

Use these exact `data-testid` attributes:

- `integration-console`
- `connection-status`
- `integration-name`
- `base-url`
- `api-key`
- `toggle-api-key`
- `save-configuration`
- `test-connection`
- `request-tester`
- `request-method`
- `request-path`
- `request-body`
- `send-request`
- `request-result`
- `webhook-subscriptions`
- `webhook-url`
- `webhook-event-type`
- `subscribe-webhook`
- `webhook-list`
- `event-replay`
- `event-list`
- `field-mapping`
- `source-field`
- `destination-field`
- `add-mapping`
- `mapping-list`
- `sync-status`
- `run-sync`

## Implementation requirements

- Use React state and effects where appropriate.
- Use accessible labels for form controls and semantic buttons.
- Keep the implementation in `src/App.jsx`.
- Use inline styles; do not create a separate CSS file.
- All operations must be deterministic and locally simulated.
- Do not expose the full API key in the normal display state.
- Disable actions when their preconditions are not met.
- Show validation and operation errors in the relevant section.
