# Render Budget Monitor

Build a React application that measures component render frequency and identifies components that exceed configurable render budgets.

## Implementation

Implement the application in `src/App.jsx`.

Export:

- `createRenderBudgetMonitor(initialBudgets?)`
- `useRenderBudget(componentName, monitor)`
- `App`

Do not use external performance-monitoring or state-management packages.

## Render monitor API

`createRenderBudgetMonitor(initialBudgets?)` must return an object with:

- `subscribe(callback)`: subscribe to monitor changes and return an unsubscribe function.
- `getSnapshot()`: return the current component monitoring records.
- `recordRender(componentName, renderCount)`: record a component's render count.
- `setBudget(componentName, budget)`: configure its maximum allowed render count.
- `getComponent(componentName)`: return one component's current record, or `undefined`.
- `reset()`: reset all recorded render counts to zero.

Each component record must contain:

- `name`
- `renderCount`
- `budget`
- `status`

The status must be:

- `within-budget` when `renderCount` is less than or equal to `budget`.
- `over-budget` when `renderCount` is greater than `budget`.

The default budget for a component without a configured budget is `3`.

Validate inputs:

- Component names must be non-empty strings.
- Render counts must be non-negative integers.
- Budgets must be positive integers.
- Invalid inputs must throw `TypeError` or `RangeError` as appropriate.
- Calling `setBudget` must immediately recalculate the component's status.
- Subscribers must be notified when monitor data changes.
- Unsubscribing must be safe to call more than once.

## React hook

`useRenderBudget(componentName, monitor)` must measure renders of the component using it and report those counts to the supplied monitor.

The hook must:

- Count component render invocations.
- Report updated counts after React commits.
- Avoid updating React state during render.
- Avoid duplicate reporting when effects are replayed.
- Support independent monitoring of multiple components.

## Dashboard

Create a dashboard with three monitored components:

- `Header`
- `Sidebar`
- `ActivityFeed`

Each monitored component must have a button that triggers a local state update and therefore another render.

Display for each component:

- Component name.
- Current render count.
- Configurable render budget.
- Whether it is within budget or over budget.

The dashboard must:

- Update monitoring information when components render.
- Allow each component's budget to be changed independently.
- Provide a reset action that resets the monitoring counts.
- Reinitialize the monitored components after reset so their subsequent counts start from their initial render.
- Display a clear empty or initial state only when no monitoring records exist.

## Required test IDs

Use these exact IDs:

- `render-budget-monitor`
- `render-count-Header`
- `render-count-Sidebar`
- `render-count-ActivityFeed`
- `budget-input-Header`
- `budget-input-Sidebar`
- `budget-input-ActivityFeed`
- `budget-status-Header`
- `budget-status-Sidebar`
- `budget-status-ActivityFeed`
- `render-Header`
- `render-Sidebar`
- `render-ActivityFeed`
- `reset-render-monitor`

## Constraints

- Use React and the existing starter dependencies.
- Keep styling in `src/App.jsx`; do not create a separate CSS file.
- Use semantic controls and accessible labels.
- Clean up subscriptions and effects when components unmount.
- Keep the monitoring API independently testable.
