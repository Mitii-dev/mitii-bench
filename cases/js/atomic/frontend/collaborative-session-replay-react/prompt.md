# Collaborative Session Replay

Build a collaborative session replay interface in `src/App.jsx`.

The application must let users record interactions in a sample workspace, inspect the resulting event log, and replay the recorded session.

## Workspace

Provide a sample workspace with:

- A numeric counter, initially `0`.
- A connection status, initially `Connected`.
- A note, initially empty.

Provide these workspace actions:

- Increment the counter.
- Toggle the connection status between `Connected` and `Disconnected`.
- Save a note from a text input.

## Recording

- Provide controls to start and stop recording.
- Record workspace actions only while recording is active.
- Each recorded event must contain a unique ID, event type, readable description, timestamp, action payload, and before/after workspace state.
- Preserve event order.
- Stopping recording must not remove previously recorded events.
- Actions performed while recording is stopped must not be added to the event log.

## Timeline and replay

- Display recorded events in chronological order.
- Provide a range input with `data-testid="timeline-scrubber"`.
- The timeline must support positions from the initial state (`0`) through the final recorded event.
- Moving the scrubber must immediately restore the workspace state at that position.
- Provide play, pause, and reset controls.
- Playback must advance through recorded events in order and update the workspace to each event's resulting state.
- Playback must stop automatically at the final event.
- Reset must return the workspace to its initial state and timeline position `0`.
- Do not record actions performed by replay or timeline scrubbing.

## Event inspection

- Selecting a recorded event must move the timeline to that event.
- Display the selected event's type, description, timestamp, and payload.
- Display a clear empty state when no event is selected.
- Show the current timeline position and total event count.

## Required test IDs

Use these exact test IDs:

- `recording-status`
- `start-recording`
- `stop-recording`
- `workspace-counter`
- `increment-counter`
- `workspace-connection`
- `toggle-connection`
- `workspace-note`
- `note-input`
- `save-note`
- `event-count`
- `event-list`
- `timeline-scrubber`
- `timeline-position`
- `play-replay`
- `pause-replay`
- `reset-replay`
- `event-inspector`
- `selected-event-type`
- `selected-event-description`
- `selected-event-timestamp`
- `selected-event-payload`
- `clear-session`

## Implementation constraints

- Implement the application in `src/App.jsx`.
- Keep styling in the component using inline styles.
- Use React state and effects for recording, timeline navigation, and playback.
- Clean up playback timers when playback stops or the component unmounts.
- Prevent replayed actions from being recorded as new events.
- Keep the UI usable when the event log is empty.
