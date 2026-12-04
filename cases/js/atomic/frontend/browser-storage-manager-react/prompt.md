# Browser Storage Manager

Build a browser storage management interface in `src/App.jsx`.

The interface must manage browser data across Local Storage, Session Storage, and IndexedDB. Implement working storage operations and observable feedback for success and failure states.

## Storage overview

- Provide selectable views for Local Storage, Session Storage, and IndexedDB.
- Display the selected storage type's records, including each record's key, value, and expiration status.
- Show the record count for each storage type.
- Allow users to add records with a key, value, and optional expiration time in seconds.
- Allow users to delete individual records and clear all records from the selected storage type.
- Prevent empty keys and display validation feedback for invalid input.
- Persist Local Storage and Session Storage records in their corresponding browser storage APIs.
- Store IndexedDB records in an IndexedDB database and object store. Handle unavailable or failed IndexedDB access without crashing the interface.

## Quota and persistence

- Display quota usage and available storage when `navigator.storage.estimate()` is supported.
- Provide a refresh action for quota information.
- Display a clear unsupported state when quota estimation is unavailable or fails.
- Provide a persistence request action using `navigator.storage.persist()`.
- Display whether persistent storage was granted, denied, or unsupported.

## Cleanup policies

- Provide an action to remove expired records from the selected storage type.
- Provide an action to clear all records from the selected storage type.
- Expiration is based on the record's stored expiration timestamp. Records without an expiration timestamp must not be treated as expired.
- Update the record list and counts after cleanup.

## Export and import

- Export records from all three storage types as JSON.
- Make the generated JSON available in the interface so users can copy or inspect it.
- Allow users to import JSON containing records for the supported storage types.
- Validate imported JSON before changing browser storage. Invalid JSON or an unsupported data shape must show an error and must not partially import records.
- A successful import must update the storage data and the visible record counts.

Use this JSON structure:

```json
{
  "version": 1,
  "exportedAt": "ISO-8601 timestamp",
  "stores": {
    "local": [],
    "session": [],
    "indexedDB": []
  }
}
```

Each record must contain a non-empty key, a value, and an optional numeric expiresAt timestamp.

## Quota-exceeded recovery

- Catch storage write failures, including QuotaExceededError.
- Display a visible error explaining that storage is full.
- When a write fails, preserve the pending record and offer a recovery action that removes expired records and retries the write.
- If retrying still fails, keep the error visible and do not report the record as saved.

## Required test IDs

Use these exact IDs:

- browser-storage-manager
- storage-overview
- storage-record-list
- quota-panel
- cleanup-panel
- backup-panel
- storage-error

Use storage-tab-local, storage-tab-session, and storage-tab-indexedDB for the three storage selectors. Use module-{store}-style IDs only if needed; the required IDs above must remain unchanged.

## Runtime constraints

- Implement the interface in `src/App.jsx`.
- Export App as both a named and default export.
- Use React and browser APIs only; do not add dependencies or make network requests.
- Keep styling in the component. Do not create a separate CSS file.
- Ensure asynchronous operations and IndexedDB requests handle errors without leaving the interface in a permanently loading state.
