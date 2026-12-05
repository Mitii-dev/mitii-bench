# Local File Comparison Tool

Build a React application that compares two locally selected text files and displays their line-level differences. Files must be processed entirely in the browser without uploading their contents to a server.

## Requirements

1. Allow users to select two local text files independently.
2. Display each selected file's name and size.
3. Provide a Compare Files action that reads both files and compares their contents line by line.
4. Identify unchanged, added, and removed lines.
5. Display line numbers for both original and modified files.
6. Show a summary containing the number of added, removed, and unchanged lines.
7. Handle empty files, identical files, and files with different line endings (`LF` and `CRLF`).
8. Handle file-reading errors and invalid comparison states without crashing.
9. Handle large files efficiently. Avoid an O(n × m) full-matrix comparison algorithm, and avoid rendering an unnecessarily large DOM.
10. Keep file processing local to the browser.

## Behavior

- Initially, no comparison result should be displayed.
- Selecting either file should update its filename and size.
- Selecting a different file should invalidate the previous comparison result.
- Compare Files must be disabled until both files are selected.
- While files are being read and compared, show a processing state and prevent duplicate comparisons.
- Display removed lines and added lines as separate entries.
- Unchanged lines must remain identifiable.
- Empty files must be valid comparison inputs.
- Identical files must produce zero added and removed lines.
- Limit the number of rendered diff rows to a reasonable amount while retaining accurate total counts. Inform users when additional rows are not displayed.
- Display a useful error message if either file cannot be read.

## Interface

Provide these exact test IDs:

- `file-a-input`
- `file-b-input`
- `file-a-name`
- `file-b-name`
- `compare-files`
- `comparison-status`
- `diff-summary`
- `diff-output`
- `diff-line`
- `file-error`

Each diff row must expose its change type through a `data-change` attribute with one of these values: `added`, `removed`, or `unchanged`.

Use accessible labels for file inputs and buttons. Announce comparison status changes using an appropriate live region.

## Implementation

Implement the application in `src/App.jsx` for the `react-js` starter. Use browser File APIs and JavaScript; do not introduce a server, backend, or additional package dependency.
