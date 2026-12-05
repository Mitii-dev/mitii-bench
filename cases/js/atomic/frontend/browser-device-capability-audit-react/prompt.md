# Browser Device Capability Inspector

Build a React interface that audits browser capabilities and displays
whether common browser APIs are supported, their permission states,
and recommended fallbacks when unavailable.

Implement the feature in `src/App.jsx`.

## Required capabilities

Inspect these browser capabilities:

- Notifications
- Geolocation
- Clipboard
- Camera
- Microphone

## Capability information

For each capability, display:

- Capability name
- Support status: Supported or Unsupported
- Permission status, where available
- A recommendation describing what the user can do when the capability
  is unsupported, denied, or unavailable

Use feature detection rather than assuming that browser APIs exist.

## Permission handling

- Read the Notification API permission state when available.
- Use the Permissions API to query Geolocation, Camera, and Microphone
  permission states when supported.
- Display `Unknown` when a permission state cannot be determined.
- Display `Not applicable` when a capability does not expose a
  permission state through the available browser APIs.
- Handle rejected or unsupported permission queries without crashing.
- Do not automatically request permissions or activate hardware.

## Refresh behavior

Provide a Refresh button that reruns the capability inspection and
updates the displayed results.

## Required UI

The interface must include:

- A heading identifying the Device Capability Inspector.
- A capability list containing all five capabilities.
- Support and permission information for each capability.
- A recommendation for each capability.
- A Refresh button.
- A visible loading state while inspection is running.

## Required test IDs

Use these exact `data-testid` values:

- `device-capability-inspector`
- `capability-list`
- `capability-item`
- `capability-name`
- `capability-support`
- `capability-permission`
- `capability-recommendation`
- `refresh-capabilities`
- `inspection-loading`

Each capability item must expose its capability identifier through
a `data-capability` attribute. Use these identifiers:

- `notifications`
- `geolocation`
- `clipboard`
- `camera`
- `microphone`

## Runtime constraints

- Implement the interface in `src/App.jsx`.
- Use browser feature detection.
- Handle missing APIs and permission-query failures safely.
- Do not request permissions, read clipboard contents, access location,
  or start camera/microphone streams.
- Keep styling in the main component. Do not add a separate CSS file.
