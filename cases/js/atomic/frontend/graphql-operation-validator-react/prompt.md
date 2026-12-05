# GraphQL Operation Validator

Build a React-based GraphQL Operation Validator that allows users to provide a GraphQL schema and an operation document, then validates the operation against the schema.

Use the `graphql` npm package for GraphQL parsing, schema construction, and operation validation.

## Requirements

1. Provide a GraphQL schema editor that accepts SDL (Schema Definition Language).
2. Provide an operation editor supporting GraphQL queries and mutations.
3. Provide a Validate button that validates the operation against the supplied schema.
4. Detect and report:
   - Unknown fields.
   - Unknown arguments.
   - Invalid argument values.
   - Field selection errors.
   - Incompatible variable and argument types.
   - GraphQL syntax errors.
5. Display all detected validation errors rather than stopping after the first error.
6. Display the error message and source line and column when available.
7. Show a clear success state when the operation is valid.
8. Handle invalid schema definitions and malformed operation documents without crashing.
9. Prevent validation when either the schema or operation is empty.
10. Provide a Reset button that restores the initial example.

## Behavior

- Validation must use the currently entered schema and operation.
- Editing either input must not silently reuse previous validation results.
- Multiple validation errors must be displayed together.
- Valid operations must produce a success state.
- Invalid operations must produce an error state with actionable messages.
- Invalid schema SDL must produce a schema error rather than an application crash.
- Reset must restore both editors and clear previous validation results.

## Interface

Required elements and test IDs:

- Main container: `graphql-validator`
- Schema editor: `schema-editor`
- Operation editor: `operation-editor`
- Validate button: `validate-operation`
- Reset button: `reset-operation`
- Results container: `validation-results`
- Validation status: `validation-status`
- Error list: `validation-errors`

Use accessible labels for both editors and buttons.

## Implementation

Implement the application in `src/App.jsx`.

Use the `graphql` package for schema construction, parsing, and validation. Do not implement GraphQL validation using regular expressions or string matching.

Keep styling in the main React component. Do not create separate CSS files.
