# Todo App with Browser Storage

Medium React case. The seed is a working **in-memory** todo app with stub hooks in
`src/storage.js`. The agent has to put each piece of state in the right browser
storage:

| State | Storage | Hidden test file |
|---|---|---|
| Todo list | `localStorage` (`todo-app:todos`) | `tests/local-storage.test.jsx` |
| Draft + filter | `sessionStorage` (`todo-app:draft`, `todo-app:filter`) | `tests/session-storage.test.jsx` |
| Theme + owner | Cookies (`todo_theme`, `todo_owner`) | `tests/cookies.test.jsx` |
| Archive | IndexedDB (`todo-app` v1, store `archive`) | `tests/indexed-db.test.jsx` |

Each storage type has its own `test:` check, so a report shows which ones the agent
got right.

## What each file checks

- **localStorage:** JSON array shape, mount hydration, toggle/delete persistence,
  remount (reload), unique ids for back-to-back adds, fallback for corrupt / non-array
  / malformed entries, quota errors, cross-tab `storage` event sync (update, key
  removed, `clear()`, ignoring other keys and `sessionStorage` events), and hook
  semantics (queued updater functions, structured values, `remove()`).
- **sessionStorage:** the draft lives only in `sessionStorage`, survives a reload and
  is removed when empty. The filter persists with `aria-pressed` state. A new tab
  (cleared `sessionStorage`) keeps todos but resets the draft and filter. Invalid stored
  filter values fall back to `all`.
- **Cookies:** theme hydration and allow-list, `path=/`, `SameSite=Lax`, 365-day
  lifetime (checked by capturing raw `document.cookie` writes), theme kept when web
  storage is cleared, `encodeURIComponent` round-trip for `; = &` and non-ASCII names,
  exact-name parsing next to look-alike cookies, malformed percent-encoding, deletion,
  and no todos in cookies.
- **IndexedDB** (via `fake-indexeddb`, a fresh `IDBFactory` per test): v1 schema with
  keyPath and index, `Loading` → `Ready` async state, newest-first ordering,
  archive moves completed todos in one transaction with real `Date` values, the archive
  survives a reload with web storage cleared, restore and delete, and `Unavailable`
  when `indexedDB` is missing or `open` throws.

`fake-indexeddb` is a dev dependency of the `react-js` starter and is also listed in
`packages:`, so older starter installs get it at run time.

## Local verify

```bash
pnpm case:validate
pnpm case:dry-run frontend-browser-storage-todo-react
```
