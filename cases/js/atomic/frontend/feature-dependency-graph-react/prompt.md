# Feature Dependency Resolver

Build a Workspace Feature Manager in React. Implement the interface in `src/App.jsx`.

## Objective

Create a feature dependency resolver that allows workspace administrators to enable and disable features only when their dependencies are satisfied.

The interface must detect circular dependencies and explain why a feature cannot be enabled.

## Feature definitions

Use the following fixed feature dependency graph:

| Feature ID       | Feature name     | Dependencies                 |
| ---------------- | ---------------- | ---------------------------- |
| workspace-core   | Workspace Core   | None                         |
| user-directory   | User Directory   | workspace-core               |
| audit-trail      | Audit Trail      | workspace-core               |
| reporting        | Reporting        | user-directory, audit-trail  |
| scheduled-export | Scheduled Export | reporting                    |
| team-workspaces  | Team Workspaces  | user-directory               |
| billing-center   | Billing Center   | team-workspaces, audit-trail |
| workflow-engine  | Workflow Engine  | automation                   |
| automation       | Automation       | workflow-engine              |

The graph must remain fixed and must not be editable through the UI.

## Initial state

- Workspace Core starts enabled.
- Every other feature starts disabled.

## Dependency resolution

A feature can be enabled only when all its direct and transitive dependencies are enabled.

When an administrator attempts to enable a feature:

1. Check whether the feature participates in a dependency cycle.
2. Check whether each dependency is enabled.
3. If a dependency is itself blocked, explain the dependency chain responsible.
4. Enable the feature only when all requirements are satisfied.
5. Otherwise, keep its state unchanged and display an explanatory message.

A feature with a circular dependency must never be enabled.

## Cycle detection

- Detect cycles in the dependency graph.
- Identify the features participating in a cycle.
- Display a cycle indicator for affected features.
- Explain the cycle path, for example:
  `Workflow Engine → Automation → Workflow Engine`.
- Features depending on a cyclic feature must also be blocked, with an explanation.

## Disable behavior

- An enabled feature may be disabled if no enabled feature depends directly on it.
- Do not allow an administrator to disable a feature that is still required by an enabled feature.
- Display the names of enabled dependent features when a disable operation is rejected.
- Disabling an allowed feature must update the feature state immediately.

## Feature status

Each feature must visibly display one of these states:

- Enabled
- Disabled
- Blocked
- Cycle detected

A disabled feature with all dependencies satisfied should display Disabled, not Blocked.

A feature with unsatisfied dependencies should display Blocked.

## Required UI

- Display all features in a feature list.
- Display each feature's direct dependencies.
- Provide an Enable or Disable button for each feature.
- Display a dependency graph or equivalent structured dependency representation.
- Display a reason for blocked features.
- Display cycle details for cyclic features.
- Display a live status message after every attempted operation.

## Required test IDs

- Feature list: `feature-list`
- Dependency graph: `dependency-graph`
- Feature card: `feature-card-{featureId}`
- Feature status: `feature-status-{featureId}`
- Feature action: `feature-toggle-{featureId}`
- Dependency list: `feature-dependencies-{featureId}`
- Block reason: `feature-reason-{featureId}`
- Cycle indicator: `feature-cycle-{featureId}`
- Live status message: `feature-status-message`

Use the feature IDs from the feature definitions exactly.

## Accessibility and implementation

- Use semantic buttons and headings.
- Give every feature action an accessible name containing the feature name.
- Use an `aria-live` region for operation feedback.
- Keep styling in `src/App.jsx`.
- Do not use external dependency-graph libraries.
- Export the component as a named `App` export.
