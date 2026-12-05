Build a file manager in `src/App.jsx` using the React starter.

## File selection and management

- Support selecting and uploading multiple files.
- Display each file's name, type, size, upload status, and progress.
- Prevent duplicate files from being added. Identify duplicates using file name, size, and last-modified timestamp.
- Allow removing files that are not currently uploading.
- Support setting a priority for each queued file: Low, Normal, or High.

## Chunked uploads

- Split files into chunks and track completed chunks.
- Display upload progress as a percentage and completed chunk count.
- Process queued files in priority order: High, Normal, then Low.
- Support pausing and resuming uploads from the last completed chunk.
- Support retrying failed uploads from the beginning.
- Support cancelling an upload. A cancelled file must not continue uploading.
- Keep progress and status synchronized with each upload operation.

The frontend may simulate chunk transfer using asynchronous operations; a real upload server is not required.

## Storage and error handling

- Display storage availability and used storage.
- Enforce a storage capacity of 10 MB.
- Reject files that exceed available storage and show a useful error.
- Simulate a storage failure that causes active uploads to fail safely.
- Allow recovery after storage becomes available again.
- Do not mark a failed or cancelled file as completed.

## Previews and image transforms

- Allow previewing selected files.
- Display image previews for supported image files and file details for other file types.
- Support rotating an image preview and changing its scale.
- Provide a download action for files.
- Provide a transformed-image download action when the selected file is an image.

## Upload queue

- Display queued, uploading, paused, completed, failed, and cancelled states.
- Allow users to change priority before an upload begins.
- Start queued uploads in priority order.
- Show a useful empty state when no files have been selected.

## Required test IDs

Use these stable test IDs:

- `file-manager`
- `file-input`
- `upload-queue`
- `storage-status`
- `storage-error-toggle`
- `file-list`
- `file-row-{fileId}`
- `file-priority-{fileId}`
- `file-progress-{fileId}`
- `file-status-{fileId}`
- `upload-file-{fileId}`
- `pause-upload-{fileId}`
- `resume-upload-{fileId}`
- `retry-upload-{fileId}`
- `cancel-upload-{fileId}`
- `remove-file-{fileId}`
- `preview-file-{fileId}`
- `file-preview`
- `preview-image`
- `rotate-image`
- `scale-image`
- `download-file-{fileId}`
- `download-transformed-image`

Use accessible labels for all inputs and actions. Keep the complete implementation in `src/App.jsx`; do not create a separate CSS file.
