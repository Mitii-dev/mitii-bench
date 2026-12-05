# Per-Document Collaboration Roles

Build a document collaboration interface in `src/App.jsx` that supports document-specific access roles and immediate permission updates.

## Documents and collaborators

- Display at least two selectable documents.
- Each document must maintain its own collaborator list and role assignments.
- Provide collaborators with the roles `owner`, `editor`, `commenter`, and `viewer`.
- Include a way to preview the document as a selected collaborator.
- Switching documents must show that document's own collaborators and permissions.
- Role changes must affect only the selected document.

## Permission rules

- **Owner:** Can read, edit document content, comment, and manage collaborator roles.
- **Editor:** Can read, edit document content, and comment.
- **Commenter:** Can read and comment, but cannot edit document content.
- **Viewer:** Can read but cannot edit or comment.

## Access management

- Provide a role selector for each collaborator.
- Changing a role must update the selected document's permission state immediately.
- The owner role must not be assignable to another collaborator.
- The existing owner cannot be demoted or removed.
- Role changes must not affect collaborators on another document.
- Display each collaborator's current role.

## Document interactions

- Display the selected document's content.
- Allow editing only when the active collaborator is an owner or editor.
- Allow adding comments only when the active collaborator is an owner, editor, or commenter.
- Display existing comments.
- Permission changes must immediately enable or disable the relevant controls without requiring a page reload.

## Required test IDs

Use these exact test IDs:

- `document-selector`
- `active-document-title`
- `active-collaborator`
- `collaborator-list`
- `collaborator-row-{collaboratorId}`
- `role-select-{collaboratorId}`
- `collaborator-role-{collaboratorId}`
- `document-content`
- `edit-document`
- `comment-input`
- `add-comment`
- `comment-list`
- `permission-summary`
- `clear-comments`

## Implementation constraints

- Implement the application in `src/App.jsx`.
- Keep styling in the component using inline styles.
- Use React state for documents, collaborators, roles, and comments.
- Keep role assignments isolated per document.
- Use accessible labels for interactive controls.
- Do not use external packages beyond the starter dependencies.
