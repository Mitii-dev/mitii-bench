# File Drop Routing Workspace

Build a file drop workspace that accepts multiple files and routes them into categories based on file type, metadata, and validation rules.

## File input

- Provide a drag-and-drop area.
- Support dropping multiple files simultaneously.
- Also provide a file picker for selecting multiple files.
- Prevent the browser's default behavior when files are dragged over or dropped.
- Support adding files through multiple drop or selection operations.

## File routing

Route accepted files into these categories:

- Images: image MIME types and common image extensions.
- Documents: PDF, text, Word, and spreadsheet files.
- Media: audio and video files.
- Archives: ZIP, RAR, 7z, and TAR files.
- Other: files that do not match the supported categories.

Use MIME type first and file extension as a fallback when MIME information is missing or generic.

## Validation rules

- Reject files larger than 5 MB (5 _ 1024 _ 1024 bytes).
- Reject files with an empty filename.
- Keep rejected files separate from accepted files.
- Display a clear rejection reason for each rejected file.
- Do not route rejected files into accepted categories.

## File metadata

For every accepted file, display:

- File name
- File size in readable units
- MIME type (or an indication that it is unavailable)
- Last modified date

## Workspace behavior

- Display a count for each route.
- Display accepted and rejected files separately.
- Allow users to remove an accepted file from its route.
- Allow users to clear all files and rejected records.
- Adding more files must preserve existing records.
- Do not create duplicate records for the same File object within a single selection operation.

## Required UI markers

- Drop area: `data-testid="file-drop-zone"`
- File picker: `data-testid="file-input"`
- Images route: `data-testid="file-route-images"`
- Documents route: `data-testid="file-route-documents"`
- Media route: `data-testid="file-route-media"`
- Archives route: `data-testid="file-route-archives"`
- Other route: `data-testid="file-route-other"`
- Rejected files: `data-testid="rejected-files"`
- Clear workspace: `data-testid="clear-workspace"`

Each accepted file should have a remove button with an accessible name containing its filename.

## Implementation

Use the `react-js` starter and implement the interface in `src/App.jsx`.

Keep the implementation self-contained. Do not add dependencies or create separate CSS files.
