# State Machine Driven UI

Build a deployment lifecycle simulator in React. The interface must be driven by an explicit state machine rather than independent booleans or unrelated state variables.

Implement the application in `src/App.jsx`.

## 1. Deployment states

The workflow must support these states:

- `draft`
- `validated`
- `queued`
- `deploying`
- `succeeded`
- `failed`
- `cancelled`

Display the current state prominently in the interface.

## 2. Deployment configuration

Provide a configuration form containing:

- Service name
- Image tag
- Replica count

Configuration validation must enforce:

- Service name must contain at least 3 non-whitespace characters.
- Image tag must be non-empty and contain only letters, numbers, periods, underscores, and hyphens.
- Replica count must be an integer between 1 and 10.

Configuration can only be edited while the workflow is in `draft`.

## 3. Explicit transitions

Implement the following transitions:

| Event          | Allowed source               | Target    |
| -------------- | ---------------------------- | --------- |
| `VALIDATE`     | draft                        | validated |
| `QUEUE`        | validated                    | queued    |
| `START_DEPLOY` | queued                       | deploying |
| `COMPLETE`     | deploying                    | succeeded |
| `FAIL`         | deploying                    | failed    |
| `RETRY`        | failed                       | queued    |
| `CANCEL`       | draft, validated, queued     | cancelled |
| `RESET`        | succeeded, failed, cancelled | draft     |

Transitions must be explicitly defined and validated against the current state.

## 4. Transition guards

Implement these guards:

- `VALIDATE` must reject invalid deployment configuration.
- `RETRY` must reject attempts after two retries.
- Events must only execute when their source state is allowed.
- A rejected guard or transition must not change the current deployment state.

The retry count must be visible in the interface.

## 5. Invalid-transition handling

Every attempted transition must produce a visible result.

Distinguish between:

- `invalid-transition`: the event is not allowed from the current state.
- `guard-rejected`: the event is allowed from the current state, but its guard condition failed.
- `accepted`: the transition was completed successfully.

Rejected transitions must:

- Preserve the current state.
- Display a meaningful explanation.
- Be recorded in the transition history.

Do not silently ignore invalid actions.

## 6. Deployment actions

Provide controls for:

- Validate configuration
- Queue deployment
- Start deployment
- Mark deployment successful
- Mark deployment failed
- Retry deployment
- Cancel deployment
- Reset workflow

Keep the action controls available even when an event is invalid for the current state. This allows users to observe invalid-transition handling.

The configuration form may be disabled outside the `draft` state.

## 7. Reset behavior

Reset is only allowed from terminal states:

- `succeeded`
- `failed`
- `cancelled`

A successful reset must:

- Return the workflow to `draft`.
- Clear the configuration.
- Reset the retry counter.
- Preserve the existing transition history and append the reset event.

## 8. Visual transition history

Display a chronological history of the workflow.

Each history entry must include:

- Event name
- Previous state
- Resulting state
- Outcome (`accepted`, `invalid-transition`, or `guard-rejected`)
- Explanation

History must include rejected attempts as well as successful transitions.

The history must remain visible after a reset.

## 9. Accessibility

- Use associated labels for all form fields.
- Use semantic buttons for actions.
- Announce transition feedback through an accessible live region.
- Use semantic list markup for transition history.
- Ensure the current state and transition outcomes are readable without relying only on color.

## Implementation constraints

- Use React and JavaScript.
- Do not add external packages.
- Implement the complete application in `src/App.jsx`.
- Keep the state machine logic explicit and maintainable.
- Do not implement the workflow using unrelated boolean flags.
