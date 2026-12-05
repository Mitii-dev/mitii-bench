# API Contract Test Builder

Implement a React interface that generates configurable request and response checks from a JSON API contract and executes those checks against supplied mock scenarios.

The implementation must be in `src/App.jsx`.

## Requirements

1. Provide a JSON contract editor and a JSON mock-scenarios editor.
2. Generate checks from the operations defined in the contract.
3. Allow request and response checks to be independently enabled or disabled for each operation.
4. Allow the expected response status and required response body fields to be configured for each generated operation.
5. Execute the enabled checks against the matching mock scenario.
6. Display individual assertion results and an overall pass/fail summary.

## Contract format

The contract has an `operations` array:

- `id`: unique operation identifier.
- `method`: HTTP method.
- `path`: endpoint path. Path parameters use `{parameterName}` syntax.
- `request.requiredQuery`: query parameter names that must be present.
- `response.status`: expected HTTP status.
- `response.requiredBodyFields`: response body properties that must exist.

Example:

{
"operations": [
{
"id": "get-user",
"method": "GET",
"path": "/users/{id}",
"request": {
"requiredQuery": ["includePosts"]
},
"response": {
"status": 200,
"requiredBodyFields": ["id", "name"]
}
}
]
}

## Mock scenario format

The scenarios editor accepts an array. Each scenario contains:

- `operationId`: the contract operation being tested.
- `request`: `method`, `path`, and `query`.
- `response`: numeric `status` and a JSON `body`.

Example:

[
{
"operationId": "get-user",
"request": {
"method": "GET",
"path": "/users/42",
"query": {
"includePosts": "true"
}
},
"response": {
"status": 200,
"body": {
"id": "42",
"name": "Ada"
}
}
}
]

## Behavior

- Generating checks must parse and validate the contract.
- Reject malformed JSON, an empty operations array, duplicate operation IDs, and operations with invalid required properties.
- A request check must compare the HTTP method, match the endpoint path, and verify that all required query parameters are present.
- Path parameters such as `{id}` must match a single non-empty path segment.
- A response check must compare the configured status and verify that every configured required body field exists.
- A missing scenario for an operation must produce a failed result rather than crashing.
- Disabled checks must not affect the operation's result.
- An operation passes when all its enabled assertions pass.
- The overall run passes only when every generated operation passes.
- Invalid scenario JSON must produce a visible error and must not crash the interface.
- Running tests before generating checks must produce a visible explanation.
- Editing the contract must clear stale generated checks and previous results.
- Editing scenarios must clear previous results.

## Interface

Provide:

- A contract JSON editor with `data-testid="contract-editor"`.
- A mock scenarios JSON editor with `data-testid="scenarios-editor"`.
- A Generate Checks button with `data-testid="generate-checks"`.
- A generated checks region with `data-testid="generated-checks"`.
- A Run Mock Tests button with `data-testid="run-tests"`.
- A results region with `data-testid="test-results"`.
- Visible validation errors with `data-testid="error-message"` when applicable.
- Individual operation results with `data-testid="operation-result"`.

Use accessible labels for editors and controls. Keep all implementation in `src/App.jsx`; do not create separate CSS files or install additional packages.
