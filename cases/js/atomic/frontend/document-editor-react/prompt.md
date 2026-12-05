# Document Editor

Build a document workspace in React with structured content editing,
text-anchored comments, revision history, diff viewing, restore, autosave,
and conflict resolution.

## Document workspace

- Provide a document title field with `data-testid="document-title"`.
- Render editable content as separate structured blocks.
- Support paragraph, heading, bullet, and quote block types.
- Allow users to add and remove blocks.
- Each block must have an editable text field with a stable test ID.
- Editing a block or title must mark the document as having unsaved changes.

## Comments

- Allow users to select text inside a block and create a comment on that
  selection.
- Provide a comment input with `data-testid="comment-input"` and an action
  with `data-testid="comment-submit"`.
- Store each comment with its block reference, selected text, and enough
  surrounding context to identify its anchor.
- Render comments in a panel with `data-testid="comment-list"`.
- Show the anchored text for each comment.
- If the referenced text no longer exists in the block, mark the comment
  as unresolved rather than silently attaching it to different text.
- Allow comments to be resolved and reopened.

## Revision history

- Maintain revision snapshots when autosave completes.
- Display revision entries in `data-testid="revision-history"`.
- Each revision must be restorable.
- Restoring a revision must update the document and mark it as unsaved until
  autosave completes.
- Provide a diff view comparing the current document with the latest saved
  revision.
- Distinguish added and removed content in the diff.

## Autosave

- Automatically save document changes after 500 milliseconds without edits.
- Persist the document in localStorage under the key
  `document-editor-react`.
- Display saving, saved, and unsaved status.
- Do not create duplicate revisions when the document has not changed.
- Restore the persisted document when the workspace is mounted again.
- Handle malformed persisted data by falling back to a valid initial document.

## Conflict handling

- Provide a deterministic way to simulate a remote document update.
- If a remote update arrives while local changes are unsaved, do not silently
  overwrite either version.
- Display a conflict panel with `data-testid="conflict-panel"`.
- Provide an action with `data-testid="conflict-keep-local"` to retain the
  local document.
- Provide an action with `data-testid="conflict-use-remote"` to accept the
  remote document.
- Clear the conflict after either choice.
- If no local changes are pending, a remote update can be applied directly.

## Required test IDs

- `document-editor`
- `document-title`
- `document-blocks`
- `block-editor-{blockId}`
- `block-type-{blockId}`
- `block-add-paragraph`
- `block-add-heading`
- `block-add-bullet`
- `block-add-quote`
- `block-remove-{blockId}`
- `comment-selection`
- `comment-input`
- `comment-submit`
- `comment-list`
- `comment-resolve-{commentId}`
- `revision-history`
- `revision-restore`
- `revision-diff`
- `diff-view`
- `autosave-status`
- `conflict-simulate-remote`
- `conflict-panel`
- `conflict-keep-local`
- `conflict-use-remote`

## Implementation

Implement the application in `src/App.jsx`.
Keep styling in the main component and do not add a dedicated CSS file.
