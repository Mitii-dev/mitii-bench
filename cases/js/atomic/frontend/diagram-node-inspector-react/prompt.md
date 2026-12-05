# Node Property Inspector

Build a schema-driven node property inspector for a diagram editor.

## Requirements

Implement the application in `src/App.jsx` using the existing React starter. Do not add dependencies or create separate CSS files.

### Diagram

- Display three selectable nodes: API Gateway, User Database, and Event Queue.
- Show the selected node clearly.
- Selecting a node must load its properties in the inspector.
- Display each node's current name and a relevant property summary in the diagram.
- Changes to valid properties must update the diagram immediately.

### Schema-driven inspector

Define property schemas for each node type. Generate the inspector controls from those schemas rather than hardcoding a separate form for each node.

Support these property control types:

- `text`: text input
- `number`: numeric input
- `select`: dropdown with predefined options
- `checkbox`: boolean checkbox

Use these node properties:

**Service**

- Name: required text
- Endpoint: required text
- Port: number, minimum 1, maximum 65535
- Replicas: number, minimum 1, maximum 10
- Enabled: boolean

**Database**

- Name: required text
- Engine: select with PostgreSQL and MySQL
- Host: required text
- Port: number, minimum 1, maximum 65535
- Read only: boolean

**Queue**

- Name: required text
- Provider: select with RabbitMQ and Kafka
- Topic: required text
- Partitions: number, minimum 1, maximum 32
- Durable: boolean

### Validation and updates

- Validate required text fields and numeric minimum/maximum constraints.
- Display a field-level error when a value is invalid.
- Invalid values must not update the diagram's underlying node properties.
- Keep the user's invalid input visible so it can be corrected.
- Valid changes must update the diagram immediately without requiring a separate save action.
- Switching between nodes must display that node's own property values.

### Accessibility

- Give every input an associated visible label.
- Use semantic buttons for node selection.
- Expose validation messages to assistive technology.
- Give the diagram and inspector accessible region names.

Keep the implementation focused on node selection, schema-driven controls, validation, and live graph updates.
