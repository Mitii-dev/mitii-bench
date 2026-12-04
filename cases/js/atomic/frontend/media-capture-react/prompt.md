# Media Capture Studio

Build a browser-based media capture studio in `src/App.jsx` using the existing React starter. Use browser media APIs directly and handle permissions, unsupported capabilities, asynchronous failures, and resource cleanup.

## Capability detection

- Detect camera/microphone capture support through `navigator.mediaDevices.getUserMedia`.
- Detect screen capture support through `navigator.mediaDevices.getDisplayMedia`.
- Detect recording support through `MediaRecorder`.
- Detect speech recognition through `SpeechRecognition` or `webkitSpeechRecognition`.
- Display supported and unsupported capability states.
- Use `data-testid="media-capture-studio"` for the application root and `data-testid="capability-status"` for capability information.
- Unsupported capabilities must show a clear explanation and disable their corresponding controls.

## Camera capture

- Provide a camera start action using `data-testid="start-camera-button"`.
- Request video and audio through `getUserMedia`.
- Display the active stream in a video element with `data-testid="camera-preview"`.
- Provide a stop action using `data-testid="stop-camera-button"`.
- Handle permission denial and device errors without crashing.
- Stop all tracks when camera capture is stopped or replaced.

## Screen capture

- Provide a screen start action using `data-testid="start-screen-button"`.
- Request screen capture through `getDisplayMedia`.
- Display the stream in `data-testid="screen-preview"`.
- Provide a stop action using `data-testid="stop-screen-button"`.
- Handle permission denial and user cancellation.
- Detect the display track's `ended` event and update the UI when the user stops sharing through browser controls.
- Stop all display tracks when screen capture is stopped or replaced.

## Recording controls

- Provide recording controls in `data-testid="recording-controls"`.
- Allow recording the active camera or screen stream.
- Use `MediaRecorder` and collect data chunks from `dataavailable`.
- Provide start and stop recording actions using `data-testid="start-recording-button"` and `data-testid="stop-recording-button"`.
- Display recording state and elapsed time using `data-testid="recording-status"` and `data-testid="recording-timer"`.
- Prevent recording when no active stream exists or recording is already active.
- Handle recorder errors and stop events.
- Stop recording cleanly before replacing or stopping its source stream.

## Track lifecycle

- Display active tracks and their kind, label, and state using `data-testid="track-list"` and `data-testid="track-item"`.
- Update track state when a track ends.
- Stop all active tracks when their source is stopped.
- Clean up active streams, recorder instances, timers, and event listeners on component unmount.
- Avoid duplicate capture sessions.

## Speech input

- Provide speech recognition controls in `data-testid="speech-input"`.
- Start and stop recognition using `data-testid="start-speech-button"` and `data-testid="stop-speech-button"`.
- Display recognized text in `data-testid="speech-transcript"`.
- Handle unsupported browsers, permission errors, recognition errors, and recognition end events.
- Do not require speech recognition for camera or screen recording.

## Export

- When recording completes and recorded data exists, create an exportable media Blob.
- Display the recorded media type and file size.
- Provide an export action using `data-testid="export-recording-button"`.
- Export using a downloadable object URL and a meaningful filename.
- Revoke object URLs when replaced or when the component unmounts.
- Keep export disabled when no recording is available.

## Error handling and accessibility

- Display actionable errors using `data-testid="capture-error"`.
- Clear stale errors when a new operation begins.
- Use accessible labels, semantic buttons, and live regions for recording and permission status.
- Do not assume browser APIs exist in the test environment.
- Keep styling in `src/App.jsx`; do not add a separate CSS file.
- Use React state, refs, and effects appropriately.
