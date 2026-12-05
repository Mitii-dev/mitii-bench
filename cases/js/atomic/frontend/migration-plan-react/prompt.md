# Database Migration Planner

Build a React component that validates database migration dependencies, orders migration steps for execution, and identifies destructive or irreversible operations.

## Input format

Implement the feature in `src/App.jsx` and export a named `App` component.

Accept a JSON array of migration steps. Each step has this shape:

{
"id": "create-users",
"description": "Create users table",
"dependsOn": [],
"operation": "CREATE_TABLE",
"destructive": false,
"irreversible": false
}

Fields:

- `id`: required, non-empty, unique string.
- `description`: required, non-empty string.
- `dependsOn`: required array of migration IDs. It may be empty.
- `operation`: required non-empty string.
- `destructive`: optional boolean, defaults to false.
- `irreversible`: optional boolean, defaults to false.

Reject invalid JSON, non-array input, invalid step objects, duplicate IDs, missing required fields, invalid field types, and duplicate dependency IDs within a step.

## Dependency validation

- Every dependency must reference an existing migration ID.
- A migration cannot depend on itself.
- Reject missing dependencies and self-dependencies.
- Detect dependency cycles and prevent execution planning when a cycle exists.
- Report useful validation errors that identify the affected migration or dependency.

## Execution ordering

- Produce a topological execution order.
- Every dependency must appear before the migration that depends on it.
- When multiple migrations are eligible at the same time, preserve their original input order.
- Include every migration exactly once in a valid plan.
- Do not produce a partial execution plan when dependency validation fails or a cycle is detected.

## Risk identification

A migration is considered risky when either `destructive` or `irreversible` is true.

Classify each migration as:

- `Safe`: neither flag is true.
- `Destructive`: only `destructive` is true.
- `Irreversible`: only `irreversible` is true.
- `Destructive & Irreversible`: both flags are true.

Show the risk classification for every migration in the execution plan. Do not infer risk from the operation name; use the explicit boolean metadata.

## Results

Display:

- Total migration count.
- Safe migration count.
- Risky migration count.
- Ordered execution plan.
- Each migration's ID, description, operation, dependencies, and risk classification.
- A visible validation error when the input cannot produce a valid plan.

When validation fails, hide the execution plan and summary counts. A subsequent valid comparison must clear the previous error.

## Required test IDs

- `migration-planner`
- `migration-input`
- `generate-plan`
- `migration-error`
- `plan-summary`
- `total-migrations`
- `safe-count`
- `risky-count`
- `execution-plan`
- `migration-step`
- `step-id`
- `step-description`
- `step-operation`
- `step-dependencies`
- `risk-indicator`

## Constraints

- Use local React state only.
- Do not connect to a database or execute SQL.
- Do not add backend services or persistent storage.
- Keep all styling in `src/App.jsx`.
