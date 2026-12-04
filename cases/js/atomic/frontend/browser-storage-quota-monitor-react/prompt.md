# Browser Storage Quota Monitor

Build a browser storage monitoring console that displays storage usage, estimates quota pressure, and helps users clean up application-owned data.

## Storage monitoring

- Use `navigator.storage.estimate()` to retrieve browser-reported storage usage and quota.
- Display usage and quota in readable byte units.
- Calculate usage percentage as `usage / quota * 100`.
- Handle missing, zero, or unavailable quota values without producing `NaN` or `Infinity`.
- Provide a refresh button to retrieve the latest estimate.
- Display a clear unsupported or error state if the Storage API is unavailable or the estimate request fails.

## Quota pressure

Display a storage pressure status based on usage percentage:

- Below 75%: Normal
- 75% to below 90%: Elevated
- 90% or above: Critical

Show a visual usage indicator and the corresponding status.

## Application-owned data

- Inspect only `localStorage` keys beginning with `app-data:`.
- Display each matching key and its stored value size.
- Allow users to select individual entries.
- Provide a select-all control for the displayed application-owned entries.
- Display the number of owned entries and their combined stored value size.

## Cleanup

- Provide a cleanup action for selected entries.
- Remove only selected keys beginning with `app-data:`.
- Never delete unrelated localStorage entries.
- Update the entry list, count, selected state, and total owned-data size after cleanup.
- Disable cleanup when no entries are selected.
- Refresh the browser storage estimate after successful cleanup.

## Required UI markers

- Main container: `data-testid="storage-monitor"`
- Usage: `data-testid="storage-usage"`
- Quota: `data-testid="storage-quota"`
- Usage percentage: `data-testid="storage-percentage"`
- Pressure status: `data-testid="storage-pressure"`
- Refresh button: `data-testid="storage-refresh"`
- Owned data list: `data-testid="owned-data-list"`
- Select all: `data-testid="owned-select-all"`
- Cleanup button: `data-testid="cleanup-selected"`
- Owned entry count: `data-testid="owned-entry-count"`

## Implementation

Use the `react-js` starter and implement the interface in `src/App.jsx`.

Keep the implementation self-contained. Do not add dependencies or create separate CSS files.

Note: Browser-reported usage and quota are origin-level estimates. They are not necessarily limited to the application-owned entries shown in the cleanup list.
