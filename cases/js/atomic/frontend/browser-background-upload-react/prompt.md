# Resumable Background Upload Manager

Build a React interface for managing multiple large-file uploads using
chunked HTTP transfers. Users must be able to monitor per-file progress,
pause an upload, resume an interrupted upload, and retry failed uploads.

Implement the feature in `src/App.jsx`.

## Upload configuration

- Allow users to select multiple files.
- Use a fixed chunk size of 1 MiB (1,048,576 bytes).
- Split each file into sequential chunks.
- Send each chunk as a separate HTTP request.
- Track progress independently for every file.
- Calculate progress from the bytes confirmed as uploaded by the server.
- Display progress as a percentage from 0 to 100.

## HTTP API contract

Use these endpoints:

### Initialize or recover an upload

`POST /api/uploads/init`

JSON request body:

{
"fileName": "archive.zip",
"fileSize": 5242880,
"fileType": "application/zip",
"lastModified": 1700000000000,
"chunkSize": 1048576,
"fileKey": "archive.zip-5242880-1700000000000"
}

Expected JSON response:

{
"uploadId": "upload-123",
"uploadedChunks": [0],
"status": "uploading"
}

The server may return an existing upload session for the same fileKey.
Do not assume that a newly selected file always starts at chunk zero.

### Retrieve upload state

`GET /api/uploads/:uploadId`

Expected JSON response:

{
"uploadId": "upload-123",
"uploadedChunks": [0, 1],
"status": "uploading"
}

The uploadedChunks array contains zero-based chunk indexes confirmed
by the server.

### Upload a chunk

`PUT /api/uploads/:uploadId/chunks/:chunkIndex`

Send the chunk as the request body.

Include these headers:

- `Content-Type: application/octet-stream`
- `Content-Range: bytes start-end/total`

The end offset is inclusive.

A successful response indicates that the server has accepted the chunk.

### Complete an upload

`POST /api/uploads/:uploadId/complete`

Expected JSON response:

{
"uploadId": "upload-123",
"status": "completed"
}

## Resume and interruption behavior

- Store the uploadId and fileKey mapping in localStorage.
- When the same file is selected again, retrieve its existing server
  state before uploading additional chunks.
- Skip every chunk index already confirmed by the server.
- Pause must abort the current in-flight chunk request.
- Resume must retrieve server state again before continuing.
- A failed request must mark only the affected file as failed.
- A failed upload must expose a Retry action.
- Retry must reconcile server state and must not upload confirmed chunks
  again.
- Do not mark a file completed until the completion endpoint succeeds.
- Do not allow duplicate concurrent upload loops for the same file.
- Handle zero-byte files without division-by-zero errors. Complete them
  without sending chunk requests.

## Per-file UI

For every selected file, display:

- File name
- File size
- Upload status: Queued, Uploading, Paused, Failed, or Completed
- Progress percentage
- A progress bar with an accessible label
- A Pause button while uploading
- A Resume button while paused
- A Retry button after failure

Display an error message for failed uploads.

## Required test IDs

Use these exact `data-testid` values:

- `upload-manager`
- `file-input`
- `upload-list`
- `upload-item`
- `upload-file-name`
- `upload-file-size`
- `upload-status`
- `upload-progress`
- `upload-progress-bar`
- `pause-upload`
- `resume-upload`
- `retry-upload`
- `upload-error`

Each upload item must expose its stable identifier through
`data-upload-id`. It must also expose its fileKey through `data-file-key`.

## Runtime constraints

- Implement the UI in `src/App.jsx`.
- Use the browser Fetch API for HTTP requests.
- Use AbortController to support pausing in-flight requests.
- Use localStorage to retain upload session identifiers.
- Do not use third-party upload libraries.
- Do not simulate upload progress with timers.
- Handle HTTP errors, rejected requests, and malformed responses.
- Keep styling in the main component; do not add a separate CSS file.
