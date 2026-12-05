# Diagram Rule Validator

Build an interactive diagram validation tool in React. Users must be able to manage a directed graph, configure validation rules, and inspect validation errors.

## Requirements

1. Display a diagram containing nodes and directed connections.
2. Allow users to add nodes with a label and one of these types: `Start`, `Service`, `Database`, or `Worker`.
3. Allow users to add directed connections by selecting a source and target node.
4. Display existing connections and allow each connection to be removed.
5. Prevent duplicate connections and connections that reference nonexistent nodes.
6. Provide configurable validation rules:
   - Check whether the required `Start → API` connection exists.
   - Check whether the required `API → Database` connection exists.
   - Restrict allowed node types. The allowed types must be individually configurable.
   - Check whether the graph contains directed cycles.
7. Provide a Validate action that evaluates the current graph against the enabled rules.
8. Display the validation result, including the number of errors and a list of actionable findings.
9. Each finding must identify the relevant rule and node or connection when applicable.
10. Revalidate the current graph when Validate is clicked again. Graph or rule changes must not leave stale validation results presented as current.

## Behavior

- Initialize the graph with `Start`, `API`, `Database`, and `Worker` nodes.
- Initialize connections with `Start → API` and `API → Database`.
- The initial allowed node types are `Start`, `Service`, and `Database`.
- The initial validation rules are all enabled.
- The initial graph must report the disallowed `Worker` node when validation runs.
- Removing a required connection must produce a missing-connection finding when its rule is enabled.
- Adding a connection that creates a directed cycle must produce a cycle finding when cycle validation is enabled.
- Disabling a rule must prevent that rule from producing findings.
- A graph with no findings must display a successful validation state.
- Adding a node or connection must update the available connection choices.
- Reject empty node labels, duplicate node labels, duplicate connections, and connections with missing endpoints. Show an understandable error for rejected input.
- Do not report a cycle when cycle validation is disabled.

## Interface

Provide:

- A node list with each node's label and type.
- A connection list with source, target, and a remove action.
- A node creation form.
- A connection creation form.
- Rule controls for the two required connections, allowed node types, and cycle detection.
- A Validate button.
- A validation summary and findings list.

Use these required test IDs:

- `diagram-validator`
- `node-list`
- `connection-list`
- `add-node-form`
- `node-label-input`
- `node-type-select`
- `add-connection-form`
- `connection-source-select`
- `connection-target-select`
- `required-start-api-rule`
- `required-api-database-rule`
- `allowed-type-start`
- `allowed-type-service`
- `allowed-type-database`
- `allowed-type-worker`
- `cycle-detection-rule`
- `validate-diagram`
- `validation-summary`
- `validation-findings`
- `form-error`

Implement the application in `src/App.jsx`. Use React without additional dependencies.
