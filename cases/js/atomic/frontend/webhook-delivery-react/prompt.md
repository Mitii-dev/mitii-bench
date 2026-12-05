# Webhook Delivery Inspector

Build a Webhook Delivery Inspector that allows users to inspect webhook
events, review delivery attempts, retry failed deliveries, replay original
payloads, and inspect signature verification status.

## Requirements

1. Display a list of webhook events with:
   - Event ID
   - Event type
   - Creation timestamp
   - Delivery status
   - Number of delivery attempts

2. Allow selecting an event to inspect its details.

3. Display the selected event's delivery attempt history, including:
   - Attempt number
   - HTTP response status
   - Timestamp
   - Response message
   - Attempt outcome

4. Display signature verification status independently from delivery
   status. Support verified and invalid signature states.

5. Allow retrying failed deliveries.
   - Only failed deliveries can be retried.
   - A retry creates a new delivery attempt.
   - Update the event's delivery status and attempt count.
   - Prevent duplicate retry submissions while processing.

6. Allow replaying the original event payload.
   - Replay must use the original payload, not a modified copy.
   - Create a new delivery attempt.
   - Display the replay result in the attempt history.
   - Prevent duplicate replay submissions while processing.

7. Display the original JSON payload in a readable format.

8. Provide appropriate empty, success, and error states.

## Behavior

- Initialize the inspector with multiple mock webhook events.
- Include both successful and failed deliveries.
- Include verified and invalid signature examples.
- Selecting an event updates its details and attempt history.
- Retrying a failed event creates a successful new attempt.
- Replaying an event creates a new successful attempt without
  modifying its original payload.
- Actions must not create duplicate attempts when triggered repeatedly
  during processing.
- Disable retry when an event is not failed.
- Show an appropriate message when no delivery attempts exist.

## Interface

Use these required test IDs:

- `webhook-delivery-inspector`
- `webhook-event-list`
- `webhook-event`
- `delivery-attempts`
- `delivery-attempt`
- `signature-status`
- `webhook-payload`
- `retry-delivery`
- `replay-payload`
- `action-feedback`

Use accessible labels and semantic buttons.

## Implementation

Implement the application in `src/App.jsx` using the `react-js` starter.

Use React state and deterministic mock data. Do not require an external
webhook service, backend, database, or authentication system.
