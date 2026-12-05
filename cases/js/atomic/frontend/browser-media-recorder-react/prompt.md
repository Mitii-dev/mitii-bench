# Browser Media Recording Studio

Build a browser-based audio recording studio in `src/App.jsx` using React and the browser's native MediaRecorder and getUserMedia APIs.

## Requirements

### Microphone permissions

- Provide a button to request microphone access and start recording.
- Request audio-only access using `navigator.mediaDevices.getUserMedia`.
- Do not request microphone access until the user starts recording.
- Display a visible error if permission is denied, the microphone is unavailable, or recording APIs are unsupported.
- Allow the user to retry after an error.

### Recording controls

- Support starting, pausing, resuming, and stopping a recording.
- Show the current recording state: idle, requesting permission, recording, paused, or ready.
- Disable controls when their actions are not valid for the current state.
- Prevent starting another recording while permission is being requested or a recording is active.
- Stop microphone tracks when recording stops or the component unmounts.

### Preview and download

- After stopping, create a playable audio preview using the recorded media.
- Provide a download link for the recording.
- Download the recording as `recording.webm`.
- Do not upload audio to a server.
- Allow the user to record again, replacing the previous preview and releasing its object URL.

### Error handling and cleanup

- Handle rejected microphone permission requests.
- Handle failures while creating or starting the MediaRecorder.
- Display errors in the interface and allow the user to retry.
- Release microphone tracks and generated object URLs when they are no longer needed.
- Do not show a playable preview or download link before a recording is available.

## Required test IDs

Use these exact `data-testid` values:

- `recording-status`
- `start-recording`
- `pause-recording`
- `resume-recording`
- `stop-recording`
- `audio-preview`
- `download-recording`
- `recording-error`

## Expected behavior

- Initially, the status is `idle`; only the start button is enabled.
- While requesting microphone access, show `requesting`.
- After recording starts, show `recording`.
- Pausing changes the status to `paused`; resuming changes it to `recording`.
- Stopping produces a playable preview and download link, and changes the status to `ready`.
- If permission is denied or an API is unavailable, show an error without crashing.
- Starting a new recording clears the previous preview and download link.

Keep all implementation and styling in `src/App.jsx`. Do not add a backend or external dependencies.
