# Recent Search History

Tests recent search history, including adding searches, preventing consecutive duplicates, removing individual entries, and clearing the entire history.

## Packages

_None beyond the starter._

## How we check

- Adding a search creates a history entry.
- Adding the same search consecutively does not create a duplicate.
- Adding different searches creates separate entries.
- Removing one entry leaves the other entries intact.
- Clearing history removes all entries.
- The Next.js application builds successfully.

## Local verify

```bash
pnpm case:validate
pnpm case:dry-run frontend-recent-search-history-next
```
