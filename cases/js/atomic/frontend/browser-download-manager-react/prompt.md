# Multi-File Download Manager

Build a React application that manages multiple browser downloads.
Users must be able to add download jobs, track progress independently,
retry failed downloads, and understand browser download limitations.

Implement the feature in `src/App.jsx`.

## Adding downloads

Provide:

- A URL input.
- A filename input.
- An Add Download button.

Validate that:

- The URL is a valid HTTP or HTTPS URL.
- The filename is not empty.
- Duplicate active or queued URLs are not added.
- Invalid input displays a visible error.

Each download must have a stable unique ID.

## Queue behavior

- Process downloads sequentially, one at a time.
- New downloads enter the queue and start automatically when possible.
- A failed download must not prevent subsequent queued downloads.
- Retry must place the failed job back into the queue.
- Retrying must not create a duplicate job.
- A completed download must not be retried.

## Download behavior

Use the Fetch API to retrieve the file.

- Check the HTTP response status.
- Read the response body using a ReadableStream reader when available.
- Update progress as chunks arrive when a valid Content-Length header
  is available.
- Calculate progress using received bytes divided by total bytes.
- When Content-Length is unavailable, show an indeterminate progress
  state until the download finishes.
- If streaming is unavailable, use response.blob() as a fallback.
- After a successful download, create a Blob URL and trigger a browser
  download using an anchor element.
- Revoke the Blob URL after the download is initiated.
- Handle network failures, non-success HTTP responses, and unsupported
  browser APIs.

## Browser limitations

Display an informational notice explaining:

- Cross-origin downloads may fail when the remote server does not allow
  CORS access.
- Progress may be unavailable when the server does not provide a
  Content-Length header.
- The browser controls the final save experience and may show its own
  download prompt.
- Downloads are not guaranteed to continue after the page is closed.

If the required Blob or object URL APIs are unavailable, show a
clear fallback message instead of crashing.

## Per-download UI

Display:

- Filename
- Source URL
- Status: Queued, Downloading, Completed, or Failed
- Progress percentage when measurable
- An accessible progress indicator
- A Retry button for failed downloads
- An error message for failed downloads

## Required test IDs

Use these exact values:

- `download-manager`
- `download-url`
- `download-filename`
- `add-download`
- `download-error`
- `download-limitations`
- `download-list`
- `download-item`
- `download-file-name`
- `download-source-url`
- `download-status`
- `download-progress`
- `download-progress-bar`
- `retry-download`

Each download item must expose its stable ID through `data-download-id`.

## Runtime constraints

- Implement the UI in `src/App.jsx`.
- Use browser Fetch, Blob, and object URL APIs.
- Do not use third-party download libraries.
- Do not simulate progress with timers.
- Keep styling in the main component.
- Handle asynchronous errors and clean up resources.
