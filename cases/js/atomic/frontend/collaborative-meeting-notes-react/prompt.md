# Live Meeting Notes Workspace

Build a collaborative meeting workspace in `src/App.jsx` that combines shared notes, action items, participant presence, and revision history.

## Shared meeting notes

- Display a meeting title and editable meeting notes.
- Allow the active participant to edit and save the notes.
- Saved changes must immediately update the shared notes visible to all participants.
- Do not create a revision when the saved content is unchanged.
- Display who last updated the notes.

## Action items

- Allow participants to create action items with a title and assignee.
- Support at least Alice and Bob as assignees.
- Display each action item's title, assignee, and completion status.
- Allow an action item to be marked complete or reopened.
- Prevent empty or whitespace-only action item titles.
- Reflect action item changes in the shared workspace.

## Participant presence

- Display Alice and Bob in a participant presence section.
- Show each participant's presence status.
- Identify the active participant.
- Allow switching between Alice and Bob.
- Provide a deterministic control to simulate a remote participant editing the shared notes.

## Revision history

- Record each saved notes change.
- Record action item creation and completion-status changes.
- Each revision must display the actor, a description of the change, and its revision number.
- Display the newest revision first.
- Do not create revisions for unchanged notes or rejected empty input.

## UI requirements

- Keep notes, action items, participant presence, and revision history visible in one workspace.
- Provide clear feedback after successful and rejected operations.
- Keep the shared state consistent when switching participants.
- Use deterministic local simulation; no backend or external service is required.

## Required test IDs

- `meeting-workspace`
- `meeting-title`
- `meeting-notes`
- `save-notes`
- `notes-last-updated`
- `action-item-input`
- `action-item-assignee`
- `add-action-item`
- `action-item-list`
- `action-item-{itemId}`
- `toggle-action-item-{itemId}`
- `participant-presence`
- `active-participant`
- `participant-select`
- `simulate-remote-edit`
- `revision-history`
- `revision-{revisionId}`
- `meeting-feedback`

## Constraints

- Implement the application in `src/App.jsx`.
- Use React state or a reducer to manage shared workspace data.
- Keep styling in the main component.
- Do not require a backend, external service, or additional package.
