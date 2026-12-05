# Collaborative Presence Layer

Build a collaborative presence layer for a shared diagram workspace in
`src/App.jsx`.

The interface must show who is participating in the workspace, what each
participant has selected, where their cursor is, and whether they are
connected.

## Required behavior

### Participants

- Display a participant list with each participant's name and connection state.
- Show a distinct visual indicator for `connected`, `reconnecting`, and
  `disconnected` states.
- Each participant must have a stable ID, name, connection status, cursor
  position, active selection, and last activity timestamp.
- Display the participant's active selection when one exists.
- Keep the local participant visible regardless of connection state.

### Cursor presence

- Render a cursor marker for each connected participant who has a cursor
  position.
- Identify each cursor with its participant's name.
- Moving the pointer over the workspace must update the local participant's
  cursor position.
- Cursor positions must remain within the workspace.

### Active selections

- Render selectable diagram nodes in the workspace.
- Selecting a node must update the local participant's active selection.
- Selecting another node must replace the previous selection.
- Provide a way to clear the local selection.
- Show remote participants' active selections in the participant list.

### Connection state

- Provide a control that cycles the local participant through
  `connected`, `reconnecting`, and `disconnected`.
- Reflect the current state in both the participant list and the connection
  control.
- A disconnected participant must not display a cursor marker.

### Stale-presence cleanup

- Use a presence TTL of 30 seconds.
- A remote participant whose `lastSeen` timestamp is older than the TTL
  must be removed automatically.
- Re-evaluate stale participants periodically, at least once every second.
- Never remove the local participant through stale-presence cleanup.
- Clean up the periodic timer when the component unmounts.

## Required test IDs

Use these exact test IDs:

- `presence-layer`
- `participant-list`
- `participant-{participantId}`
- `connection-status-{participantId}`
- `selection-{participantId}`
- `workspace`
- `workspace-node-{nodeId}`
- `cursor-{participantId}`
- `clear-selection`
- `connection-toggle`

The participant-specific IDs must use the participant's stable ID.

## Accessibility

- Use semantic buttons for selectable nodes and interactive controls.
- Give the workspace and participant list accessible labels.
- Ensure connection states are available as readable text, not color alone.
- Give cursor markers accessible names identifying their participants.

## Constraints

- Use React state and lifecycle hooks; do not use external state libraries.
- Keep all styling in `src/App.jsx`.
- Do not create separate CSS files.
- The implementation must clean up timers on unmount.
