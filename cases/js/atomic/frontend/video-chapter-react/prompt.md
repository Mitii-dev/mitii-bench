# Video Chapter Marker Editor

Build a React application that lets users create, edit, reorder, validate, and export timestamped chapters for a video.

## Video loading

- Provide a video file input accepting browser-supported video formats.
- Load the selected video into a native HTML video element.
- Read its duration from video metadata.
- Display the video duration.
- Show a useful error if the video cannot be loaded or its duration is invalid.
- Reset chapters and form state when another video is selected.

## Chapter management

- Allow users to enter a chapter title and timestamp in seconds.
- Add a chapter using the entered values.
- Display chapters with their formatted timestamps and titles.
- Allow editing an existing chapter.
- Allow deleting a chapter.
- Allow moving chapters up and down in the list.
- Prevent adding chapters with empty titles or invalid timestamps.
- Use unique IDs for chapter records.

## Validation

- Timestamps must be finite and non-negative.
- Timestamps must be less than the video duration.
- Chapter titles must contain non-whitespace characters.
- Chapter timestamps must be unique.
- Chapters must be in strictly increasing timestamp order for export.
- Display actionable validation errors.
- Revalidate after edits, deletion, and reordering.
- Do not export invalid chapter lists.

## Export

- Export chapters as a downloadable `.txt` file.
- Use the format `MM:SS Chapter title`.
- Use `HH:MM:SS` when the timestamp is one hour or longer.
- Preserve chapter order in the exported text.
- Do not include empty lines between chapters.
- Disable export when there are no chapters or validation fails.

## Required test IDs

- `video-chapter-editor` — main container
- `video-file` — video file input
- `video-preview` — video element
- `video-duration` — loaded video duration
- `chapter-title` — chapter title input
- `chapter-timestamp` — timestamp input in seconds
- `add-chapter` — add chapter action
- `chapter-list` — chapter list
- `chapter-item` — individual chapter
- `edit-chapter` — edit action
- `delete-chapter` — delete action
- `move-chapter-up` — move chapter up
- `move-chapter-down` — move chapter down
- `save-chapter` — save edited chapter
- `cancel-edit` — cancel editing
- `chapter-error` — validation or loading error
- `export-chapters` — export action

## Implementation constraints

- Implement the application in `src/App.jsx`.
- Use React state for chapter and form management.
- Use native browser video APIs.
- Keep styling in `src/App.jsx`.
- Revoke created object URLs when replacing a video or unmounting.
- Keep the implementation accessible and keyboard-operable.
