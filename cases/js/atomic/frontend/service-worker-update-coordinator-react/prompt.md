# Service Worker Update Coordinator

Build a React interface that coordinates service-worker updates while protecting users from losing unsaved work.

Implement the coordinator in `src/App.jsx` and the service worker in `public/service-worker.js`.

## Service Worker Registration

- Register `/service-worker.js` when the application loads.
- Display registration progress, success, and error states.
- Handle browsers where the Service Worker API is unavailable.
- Listen for registration `updatefound` events and the installing worker's `statechange` events.
- Detect an update when a new worker reaches the `installed` state while an existing service-worker controller is active.
- Detect an already waiting worker when the registration becomes available.

## Update Activation

- Display an update-available state when a new worker is waiting.
- Provide an update activation button.
- The button must send `{ type: "SKIP_WAITING" }` to the waiting worker using `postMessage`.
- The service worker must handle that message and call `skipWaiting()`.
- Do not activate an update while unsaved work exists.
- Disable the activation button while work is unsaved.

## Unsaved Work Protection

- Provide a text area where users can enter work.
- Track whether the current content differs from the last saved content.
- Provide a save action that marks the current content as saved.
- Register a `beforeunload` handler while work is unsaved to warn against accidental navigation or closing.
- Remove the `beforeunload` handler when all work is saved.
- If a `controllerchange` event occurs while work is unsaved, defer the page reload until the user saves.
- Reload the page only once after the controller changes and no unsaved work remains.

## Required UI

Include these elements and exact test IDs:

- Update status: `update-status`
- Registration status: `registration-status`
- Update activation button: `activate-update`
- Work text area: `work-content`
- Save button: `save-work`
- Unsaved-work indicator: `unsaved-work`

Use accessible labels for interactive controls and expose status messages through an appropriate live region.

## Lifecycle and Cleanup

- Remove service-worker and registration event listeners when the component unmounts.
- Remove worker state listeners when they are no longer needed.
- Prevent duplicate page reloads.
- Handle registration failures and activation errors without crashing the interface.

Keep the implementation in the specified files. Use React and browser Service Worker APIs without adding unrelated features.
