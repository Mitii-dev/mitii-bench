# Shared Annotation Canvas

Build a shared image annotation canvas in `src/App.jsx`. The application must simulate two collaborators working on the same image and keep annotations, comments, and selections synchronized in shared application state.

## Canvas and annotations

- Display an image-like canvas with a visible annotation layer.
- Support rectangle and ellipse annotation tools.
- Allow a collaborator to add annotations to the canvas.
- Each annotation must have a unique ID, shape type, position, dimensions, creator, and color.
- Display all annotations on the shared canvas.
- Allow annotations to be selected.
- Visually distinguish the selected annotation.
- Allow the selected annotation to be deleted.

## Collaboration

- Provide two collaborators: Alice and Bob.
- Allow switching the active collaborator.
- Annotations created by either collaborator must appear in the same shared canvas.
- Display the creator of each annotation.
- Show which collaborator currently owns the shared selection.
- Selecting an annotation must update shared selection state.
- Provide a deterministic way to simulate the other collaborator selecting an annotation.
- When the other collaborator selects an annotation, update the visible selection and collaborator presence.

## Comments

- Allow comments to be added to the currently selected annotation.
- Each comment must include its text, author, and annotation ID.
- Display comments associated with the selected annotation.
- Do not allow empty or whitespace-only comments.
- Switching the selected annotation must show only that annotation's comments.

## UI requirements

- Provide controls for rectangle and ellipse tools.
- Provide a visible active collaborator selector.
- Provide a visible selected annotation indicator.
- Provide collaborator presence information.
- Provide clear feedback when an annotation or comment is added, selected, or deleted.
- Keep all collaboration behavior deterministic without a backend.

## Required test IDs

- `annotation-canvas`
- `annotation-layer`
- `annotation-{annotationId}`
- `tool-rectangle`
- `tool-ellipse`
- `collaborator-select`
- `active-collaborator`
- `selected-annotation`
- `collaborator-presence`
- `simulate-remote-selection`
- `comment-input`
- `add-comment`
- `comment-list`
- `delete-annotation`
- `annotation-feedback`

## Constraints

- Implement the application in `src/App.jsx`.
- Use React state or a reducer for shared annotations, selection, and comments.
- Use SVG or an equivalent browser-native drawing surface.
- Do not require a backend, external service, or additional package.
- Keep the interface accessible and testable.
