# Threaded Review Comments

Build a document review interface in `src/App.jsx`. Users must be able to
attach threaded comments to selected text ranges, reply to comments, resolve
or reopen threads, and preserve comment anchors as the document is edited.

## Document editor

- Display an editable document in a textarea.
- Allow users to select a text range.
- Display the selected text and its start and end positions.
- Provide a comment input and an action to create a thread for the selected
  range.
- Do not create a thread if the selection is empty or contains only
  whitespace.
- Each thread must have a stable ID, anchor start and end offsets, quoted
  text, creation information, status, and replies.

## Threaded comments

- Display each thread with its anchored text and initial comment.
- Allow users to add replies to an existing thread.
- Preserve reply order.
- Do not allow empty or whitespace-only comments or replies.
- Display whether a thread is open or resolved.
- Allow an open thread to be resolved.
- Allow a resolved thread to be reopened.
- Keep all comments and replies when changing thread status.

## Anchor preservation

- When the document changes, update all thread anchor offsets to account
  for inserted or deleted text.
- Changes entirely before an anchor must shift both offsets by the change
  in document length.
- Changes entirely after an anchor must not change its offsets.
- Changes within an anchored range must adjust the range to cover the
  corresponding edited text.
- Preserve the thread and its replies after edits.
- Update the displayed quoted text to match the current anchored range.
- Keep anchor offsets within document boundaries.
- Multiple threads must be transformed independently and remain valid.

## Thread navigation and filtering

- Show the total thread count.
- Show the open and resolved thread counts.
- Provide filters for all, open, and resolved threads.
- Selecting a thread must highlight its anchored range in the document
  editor or otherwise clearly identify its anchor.
- Empty filter results must have a readable empty state.

## Required test IDs

Use these exact IDs:

- `comment-review`
- `document-editor`
- `selected-range`
- `comment-input`
- `add-comment`
- `thread-list`
- `thread-{threadId}`
- `thread-anchor-{threadId}`
- `reply-input-{threadId}`
- `add-reply-{threadId}`
- `resolve-thread-{threadId}`
- `reopen-thread-{threadId}`
- `filter-all`
- `filter-open`
- `filter-resolved`
- `thread-count`
- `open-thread-count`
- `resolved-thread-count`

## Accessibility

- Give the document editor an accessible label.
- Associate the comment input with a label.
- Use semantic buttons for all actions and filters.
- Expose thread status as readable text.
- Ensure thread actions identify the relevant thread.

## Constraints

- Use React state and lifecycle hooks.
- Keep all styling in `src/App.jsx`.
- Do not use external comment, editor, or state-management libraries.
- Keep thread IDs stable when document text or thread status changes.
