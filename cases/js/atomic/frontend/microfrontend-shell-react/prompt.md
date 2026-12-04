# Microfrontend Shell

Build a microfrontend host application in `src/App.jsx`. The host must
load, mount, coordinate, and unload independent frontend modules.

## Module registry and mounting

- Provide a module registry containing at least four modules:
  Overview, Orders, Inventory, and Reports.
- Each registry entry must have a unique ID, display name, and asynchronous
  loader.
- Allow users to mount multiple modules independently.
- Show loading, mounted, and failed states.
- Prevent duplicate mounting of an already mounted or loading module.
- Allow mounted modules to be individually unmounted.
- Provide a retry action when a module fails to load.

## Typed event communication

Implement a shared event bus with runtime-validated event contracts.

Support these event types:

- `navigation:changed`: `{ path: string }`
- `cart:item-added`: `{ moduleId: string, itemName: string }`
- `notification:show`: `{ level: "info" | "success" | "error", message: string }`
- `module:lifecycle`: `{ moduleId: string, action: "mounted" | "unmounted" | "loaded" | "failed" }`

Requirements:

- Validate event names and payloads before dispatching.
- Reject invalid events without notifying subscribers.
- Allow modules to subscribe to relevant events.
- Allow subscriptions to be removed.
- Display recent accepted events in an event console.

## Shared navigation

- Provide shared navigation for `/`, `/orders`, and `/inventory`.
- Navigation changes must be broadcast through `navigation:changed`.
- Every mounted module must receive navigation updates.
- Modules must display the current shared route.
- Navigation must remain available when modules are mounted or unmounted.

## Failure handling

- Display a useful error when a module loader rejects.
- A failed module must not prevent other modules from working.
- Provide a retry action for failed modules.
- Do not mount a module after its loading request has been cancelled by unmounting it.

## Lifecycle and cleanup

- Record module mount and unmount lifecycle events.
- Modules must unsubscribe from the event bus when unmounted.
- Display the number of active event subscriptions.
- Unmounting a module must not leave its event listeners active.
- Avoid duplicate subscriptions when a module is mounted again.

## Required test IDs

Use these exact IDs:

- `microfrontend-shell`
- `module-registry`
- `shared-navigation`
- `module-slot`
- `event-console`
- `lifecycle-log`
- `module-error`

Each mounted module must also expose `module-{moduleId}` as its test ID.

## Implementation constraints

- Implement the application in `src/App.jsx`.
- Use React state and lifecycle hooks.
- Use inline styles; do not add CSS files.
- Do not require external services or network requests.
- Export `App` as both a named and default export.
