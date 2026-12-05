# Feature Flag Rollout Planner

Build a React interface for configuring a feature flag rollout. Implement the UI and interactions in `src/App.jsx`.

## Required capabilities

### 1. Percentage rollout

- Provide a numeric input for the rollout percentage, constrained to integers from 0 to 100.
- Show the current percentage in the interface.
- Reject invalid values and keep the last valid value.

### 2. User targeting

- Allow targeting by user attribute: `plan`, `region`, or `role`.
- Provide a value input for the selected attribute.
- Allow targeting to be enabled or disabled.
- When targeting is disabled, the configured rule must not be presented as active.

### 3. Prerequisites

- Allow selecting one prerequisite flag from a fixed list:
  - `new-checkout`
  - `account-v2`
  - `recommendation-engine`
- Also allow choosing no prerequisite.
- Display the currently selected prerequisite.

### 4. Staged release schedule

- Display editable rollout stages. Each stage has a percentage and a date.
- Allow adding and removing stages.
- Stage percentages must be integers from 1 to 100 and strictly increase in the displayed order.
- Stage dates must be valid and must not precede the previous stage's date.
- Show a validation message when the schedule is invalid.
- Do not allow an invalid stage to be treated as a valid schedule.

## Required test IDs

Use these exact `data-testid` values:

- `feature-flag-planner`
- `rollout-percentage`
- `rollout-value`
- `targeting-enabled`
- `targeting-attribute`
- `targeting-value`
- `targeting-summary`
- `prerequisite-select`
- `prerequisite-value`
- `rollout-stages`
- `stage-row`
- `add-stage`
- `remove-stage`
- `schedule-error`
- `schedule-status`

Each stage row must expose its percentage input with `aria-label="Stage percentage"` and its date input with `aria-label="Stage date"`.

## Constraints

- Keep all behavior local to the React component; no API or persistence is required.
- Use accessible labels for all inputs and buttons.
- Implement the feature in `src/App.jsx`.
