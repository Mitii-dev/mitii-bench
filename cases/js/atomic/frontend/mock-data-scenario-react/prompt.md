# Deterministic Mock Scenario Builder

Build a React component that generates reproducible mock datasets from a seed and previews reusable API response scenarios against the generated data.

Implement the feature in `src/App.jsx` and export a named `App` component.

## Dataset generation

Provide:

- A seed text input.
- A record count input accepting integers from 1 to 100.
- A button to generate the dataset and scenario previews.

Generate records with this exact shape:

{
"id": 1,
"name": "string",
"email": "string",
"role": "admin | editor | viewer",
"active": true
}

Requirements:

- Use the seed to determine all generated values.
- The same seed and count must produce identical records in the same order.
- Different seeds must produce different datasets.
- Generating a larger dataset with the same seed must preserve the records from the smaller dataset as its prefix.
- IDs must be sequential, starting at 1.
- Emails must be unique within a generated dataset.
- Names, roles, and active values must be generated deterministically.
- Do not use `Math.random()` or the current time as generation inputs.

## API scenario definitions

Provide a JSON textarea containing an array of reusable scenarios.

Each scenario has:

- `id`: required, non-empty, unique string.
- `name`: required, non-empty string.
- `method`: one of `GET`, `POST`, `PUT`, `PATCH`, `DELETE`.
- `path`: required absolute path beginning with `/`.
- `status`: integer HTTP status from 100 to 599.
- `responseMode`: one of `collection`, `first`, `empty`, `error`.

Reject invalid JSON, invalid scenario objects, duplicate IDs, missing fields, unsupported methods or response modes, invalid paths, and invalid status codes.

## Scenario response previews

Resolve each scenario against the generated dataset:

- `collection`: response body is the complete generated dataset.
- `first`: response body is the first generated record, or `null` if unavailable.
- `empty`: response body is an empty array.
- `error`: response body is `{ "error": "Mock scenario error" }`.

Each preview must display its scenario name, method, path, status, and resolved response body.

Scenario definitions must remain editable and reusable across generation runs.

## Validation and state

- Show a useful validation error for invalid seed, count, or scenario definitions.
- Do not show partial results after a failed generation.
- A successful generation clears the previous error.
- Editing the seed, count, or scenarios must not silently modify an already generated result. Results update only after the generation button is pressed.
- An empty or whitespace-only seed is invalid.

## Required test IDs

- `mock-scenario-builder`
- `seed-input`
- `record-count`
- `scenarios-input`
- `generate-mocks`
- `generation-error`
- `generation-results`
- `generated-dataset`
- `dataset-record`
- `scenario-previews`
- `scenario-preview`
- `scenario-name`
- `scenario-method`
- `scenario-path`
- `scenario-status`
- `scenario-response`

## Constraints

- Use local React state only.
- Do not use external mock-data services or API servers.
- Do not add persistence or external dependencies.
- Keep styling in `src/App.jsx`.
