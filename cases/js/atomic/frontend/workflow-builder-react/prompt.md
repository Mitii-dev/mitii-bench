Build a visual workflow editor in `src/App.jsx` using the React starter.

### Workflow editor

- Display a workflow as editable nodes connected by dependency references.
- Support Start, Task, Condition, and End node types.
- Allow users to add Task and Condition nodes.
- Allow editing node labels and their outgoing connections.
- Task and Start nodes use a `next` connection.
- Condition nodes use separate `true` and `false` connections.
- End nodes have no outgoing connections.
- Provide a way to remove nodes, but do not allow removal of the Start or End node.
- Ensure node IDs remain unique.

### Conditional rules

- A Condition node must support a field, operator, and comparison value.
- Support `equals`, `not-equals`, `greater-than`, `less-than`, and `contains`.
- Evaluate the condition against the supplied preview input.
- Follow the true or false connection according to the result.

### Validation

- Provide a workflow validation action and display actionable errors.
- Require exactly one Start node and one End node.
- Require valid connection targets.
- Require Start and Task nodes to have a valid next connection.
- Require Condition nodes to have both true and false connections and a complete rule.
- End nodes must not have outgoing connections.
- Detect cycles across all workflow connections, including cycles not reachable from Start.
- Do not execute an invalid workflow.

### Dependency graph

- Display each node and its outgoing dependencies.
- Clearly distinguish true and false condition branches.
- Update the graph when nodes or connections change.

### Execution preview

- Provide a preview input with a field named `amount`.
- Start execution from the Start node and follow connections.
- Evaluate condition rules using the preview input.
- Display the execution path and the selected condition branch.
- Stop safely at the End node.
- Prevent execution when validation fails and display the validation errors.

### Version history

- Start with an initial saved version.
- Allow users to save the current workflow as a new version.
- Display saved versions and allow restoring an earlier version.
- Restoring a version must restore its workflow nodes and connections.

### Required test IDs

Use these stable test IDs:

- `workflow-builder`
- `workflow-validation`
- `validation-errors`
- `workflow-nodes`
- `add-task-node`
- `add-condition-node`
- `dependency-graph`
- `execution-preview`
- `preview-input`
- `run-preview`
- `preview-result`
- `version-history`
- `save-version`

Use node-specific IDs in the format `node-label-{nodeId}`, `node-next-{nodeId}`, `node-true-{nodeId}`, and `node-false-{nodeId}` where applicable.

Keep the interface usable and accessible. Implement the complete experience in `src/App.jsx`; do not add a separate CSS file.
