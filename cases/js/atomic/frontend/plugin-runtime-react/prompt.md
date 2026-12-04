# Dynamic Plugin Registry

Build a Workspace Plugin Manager in React that demonstrates a runtime plugin registry with lifecycle hooks, capability checks, dynamic registration, and plugin-level error isolation.

Implement the application in `src/App.jsx`.

## Plugin registry

Create a registry that supports:

- Registering a plugin at runtime.
- Retrieving a registered plugin by ID.
- Listing registered plugins.
- Unregistering a plugin.
- Rejecting duplicate plugin IDs.
- Rejecting invalid plugin definitions.

Each plugin definition must contain:

- A unique `id`.
- A human-readable `name`.
- A list of `requiredCapabilities`.
- An asynchronous `onActivate` lifecycle hook.
- An asynchronous `onDeactivate` lifecycle hook.

A plugin cannot be unregistered while it is active or while a lifecycle operation is pending.

## Initial plugins

Register these plugins when the application starts:

| Plugin        | ID                 | Required capability |
| ------------- | ------------------ | ------------------- |
| Notes         | `notes-plugin`     | `storage`           |
| Analytics     | `analytics-plugin` | `analytics`         |
| Export        | `export-plugin`    | `file-export`       |
| Faulty Plugin | `faulty-plugin`    | `storage`           |

The Faulty Plugin must throw an error from its activation hook to demonstrate error isolation.

Provide a Calendar plugin in a separate plugin catalog. It must not be registered initially.

- Name: Calendar
- ID: `calendar-plugin`
- Required capability: `calendar-sync`

## Capabilities

Display these capabilities with controls to grant or revoke them:

- `storage`
- `analytics`
- `file-export`
- `calendar-sync`

All capabilities are initially granted.

Before activation, verify that every capability required by the plugin is granted.

If one or more capabilities are missing:

- Do not invoke the activation hook.
- Do not mark the plugin as active.
- Display the missing capability names.
- Keep the registry and other plugins operational.

Revoking a capability does not automatically deactivate an already active plugin. The capability check is performed whenever activation is requested.

## Lifecycle behavior

Each registered plugin must support these lifecycle states:

- `registered`
- `activating`
- `active`
- `deactivating`
- `error`
- `blocked`

Activation must:

1. Reject duplicate or concurrent lifecycle operations for the same plugin.
2. Check required capabilities.
3. Set the plugin status to `activating`.
4. Invoke its asynchronous `onActivate` hook.
5. Set the status to `active` when the hook resolves.
6. Set the status to `error` and display the error when the hook rejects.

Deactivation must:

1. Invoke the plugin's asynchronous `onDeactivate` hook.
2. Set the status to `deactivating` while the hook is pending.
3. Set the status to `registered` when the hook resolves.
4. Set the status to `error` and display the error when the hook rejects.

A failed lifecycle operation must not crash the application or prevent other plugins from being activated, deactivated, registered, or unregistered.

Do not allow a second lifecycle operation for a plugin while its first operation is pending.

## Dynamic registration

Provide a Register Calendar action.

When selected, it must register the Calendar plugin and add it to the registered plugin list.

Reject duplicate registration without creating duplicate entries.

Provide an Unregister action for registered plugins. Unregistration is allowed only when the plugin is not active and has no pending lifecycle operation.

## User interface

The application must display:

- A plugin registry with each plugin's name, ID, status, and required capabilities.
- An Activate action for each registered plugin.
- A Deactivate action for each registered plugin.
- An Unregister action where permitted.
- The current registered plugin count.
- Capability grant/revoke controls.
- The Calendar plugin registration action.
- A lifecycle event log.
- Plugin-specific error messages.

Use these exact test IDs:

- `plugin-count`
- `plugin-list`
- `plugin-card-{pluginId}`
- `plugin-status-{pluginId}`
- `activate-plugin-{pluginId}`
- `deactivate-plugin-{pluginId}`
- `unregister-plugin-{pluginId}`
- `plugin-error-{pluginId}`
- `capability-toggle-{capabilityId}`
- `register-plugin-calendar-plugin`
- `lifecycle-log`

Use semantic buttons, labels, and accessible status announcements.

## Constraints

- Use React state for rendered application state.
- Keep the registry isolated from presentation logic.
- Keep lifecycle operations asynchronous.
- Isolate errors at the individual plugin level.
- Do not use external plugin-management libraries.
- Keep styling inside `src/App.jsx`.
