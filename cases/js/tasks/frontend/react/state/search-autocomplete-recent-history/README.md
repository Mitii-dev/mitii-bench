# Search with Autocomplete and Recent Search History

## Goal

Build a searchable developer resource interface with autocomplete suggestions, dataset-backed search results, query filtering, and persistent recent search history.

## Starter

`react-js` — React functional components and hooks — implement in `src/App.jsx`.

## Dataset

Use the predefined dataset in `seed/app/dataset.js` as the source of truth for search results.

The implementation must:

- Dynamically search the provided dataset.
- Avoid hardcoding resource names or search result objects.
- Support matching resource names, categories, descriptions, and keywords.
- Show relevant results for valid queries and a no-results state for unmatched queries.

## Features

- Autocomplete with case-insensitive partial resource-name matching.
- Maximum of 8 suggestions.
- Keyboard navigation with Arrow Up, Arrow Down, Enter, and Escape.
- Search result highlighting, result count, category filtering, and sorting.
- Recent search history containing up to 5 unique queries.
- Timestamped history persisted using localStorage.
- Repeated queries update their timestamp and move to the top.
- History entries can be individually removed or cleared.
- Query normalization for history-related test IDs.

## How we check

- Build validation.
- Autocomplete and keyboard selection.
- Search against the predefined dataset.
- Partial resource-name matching.
- No-results behavior.
- Recent history creation and duplicate prevention.
- Maximum history length.
- Individual history removal and clearing.

## Run

```bash
pnpm case:dry-run frontend-search-autocomplete-recent-history-react
```
