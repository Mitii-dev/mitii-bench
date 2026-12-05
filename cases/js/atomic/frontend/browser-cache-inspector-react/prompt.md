# Browser Cache Inspection Console

Build a browser cache inspection console that allows users to inspect, filter, select, and safely remove application-managed cache entries stored in `localStorage`.

## Cache ownership

- Only inspect keys that begin with `app-cache:`.
- Do not display or modify unrelated `localStorage` entries.
- Treat each matching key as one cache entry.
- Display the key, stored value, and value size.
- Handle invalid JSON values without crashing; display their raw stored value.

## Interface

Implement the following elements:

- A main container with `data-testid="cache-inspector"`.
- A search input with `data-testid="cache-search"`.
- An entry list with `data-testid="cache-entry-list"`.
- A select-all checkbox with `data-testid="cache-select-all"`.
- A selected-entry removal button with `data-testid="cache-remove-selected"`.
- An entry count with `data-testid="cache-entry-count"`.

Each cache entry must display its key and value and include a checkbox for selection.

## Filtering and selection

- Filter entries by matching the search query against their cache keys.
- Search must be case-insensitive.
- Selecting an entry must not modify its stored value.
- Select-all must select only currently visible, filtered entries.
- Changing the filter must not accidentally select hidden entries.
- Show the total number of application cache entries and the number currently selected.

## Safe removal

- Remove only entries explicitly selected by the user.
- Never remove keys outside the `app-cache:` namespace.
- The remove button must be disabled when no entries are selected.
- After removal, update the list, count, and selection state.
- Persist removals in `localStorage`.

## Empty states

- Show a clear empty state when no application cache entries exist.
- Show a different empty state when the current search has no matches.

## Implementation

Use the `react-js` starter and implement the UI in `src/App.jsx`.

Keep the implementation self-contained. Do not add dependencies or create separate CSS files.
