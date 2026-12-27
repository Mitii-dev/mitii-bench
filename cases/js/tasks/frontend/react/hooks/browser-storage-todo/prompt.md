# Todo App with Browser Storage (localStorage, sessionStorage, cookies, IndexedDB)

The seed ships a working **in-memory** todo app (`src/App.jsx`) and stub storage hooks
(`src/storage.js`). Everything is lost on reload. Make each piece of state live in the
browser storage that fits it:

| State | Storage | Why |
|---|---|---|
| Todo list | `localStorage` | Durable, shared by every tab |
| Unsaved draft + active filter | `sessionStorage` | Per tab; survives reload, not a new tab |
| Theme + owner name | Cookies | Small preferences a server could read |
| Archived todos | IndexedDB | Async, structured records, larger data |

Keep every `data-testid` from the seed. Keep `export function App` in `src/App.jsx`.
You may add files under `src/`.

## 1. Hooks in `src/storage.js`

Export these three hooks. Each one returns `[value, setValue, remove]`.

### `useLocalStorage(key, initialValue)` and `useSessionStorage(key, initialValue)`

- On first render, read `key` from the storage area and `JSON.parse` it. If the key is
  missing or the value is not valid JSON, use `initialValue`.
- `setValue(next)` accepts a value or an updater function `(previous) => next`, like
  `useState`. Several updater calls in one event must apply in order. The new value is
  written right away as `JSON.stringify(next)`.
- `remove()` deletes the key and resets the value to `initialValue`.
- Wrap every storage access in `try/catch`. If storage is unavailable or a write throws
  (for example `QuotaExceededError`), keep working in memory without crashing.
- **`useLocalStorage` only:** listen for the window `storage` event (fired when another
  tab changes `localStorage`). Only react when `event.storageArea === window.localStorage`:
  - `event.key === key` with a value: use the parsed `event.newValue`, or `initialValue`
    if it is not valid JSON.
  - `event.key === key` with `event.newValue === null` (the key was removed): reset to `initialValue`.
  - `event.key === null` (the other tab called `localStorage.clear()`): reset to `initialValue`.
  - Ignore every other key.

### `useCookie(name, defaultValue)`

- Values are strings. Read the cookie whose name is **exactly** `name`. Other cookies
  such as `xtodo_owner` or `todo_owner_backup` must not match `todo_owner`. Decode the value with
  `decodeURIComponent`. If the cookie is missing or its value cannot be decoded, use
  `defaultValue`.
- `setValue(value)` writes
  `name=<encodeURIComponent(value)>; path=/; max-age=31536000; samesite=lax`
  (365 days). Do not add `Secure`: the dev server runs on plain `http://localhost`.
- `remove()` deletes the cookie (`path=/; max-age=0`) and resets the value to `defaultValue`.

## 2. Todo list in `localStorage`

- Key: `todo-app:todos`. Value: a JSON array of `{ id, title, completed }`, where `id`
  and `title` are strings and `completed` is a boolean.
- Load the list on mount. If the stored value is missing, not valid JSON, or not an
  array, start with an empty list. Skip entries that are not objects with a string
  `id` and a string `title`.
- **Add:** submitting the form (`add-todo` button or Enter in `new-todo`) trims the title.
  Blank titles are ignored. Otherwise append `{ id, title, completed: false }`, where `id`
  must be unique even when several todos are added in the same millisecond. Then empty
  the input.
- **Toggle** (`todo-toggle` checkbox) and **delete** (`todo-delete`) update the stored list.
- `todo-count` shows only the number of todos that are not completed (for example `2`),
  whatever the filter.
- When another tab changes `todo-app:todos`, the list on screen updates.
- Never store todos in cookies or `sessionStorage`.

## 3. Draft and filter in `sessionStorage`

- **Draft:** while the `new-todo` input is not empty, `todo-app:draft` holds
  `JSON.stringify(text)`. When the input becomes empty (cleared by hand or after adding
  a todo), remove the key. On mount, the input shows the saved draft. Never write the
  draft to `localStorage` or cookies.
- **Filter:** `filter-all`, `filter-active` and `filter-completed` are buttons. The selected
  one has `aria-pressed="true"` and the others `aria-pressed="false"`. Store the selection in
  `todo-app:filter` as `JSON.stringify("all" | "active" | "completed")`. On mount, any
  other stored value means `"all"`. The list shows only matching todos.
- A new tab starts with empty `sessionStorage`. It must show all stored todos, an empty
  draft and the `all` filter.

## 4. Theme and owner in cookies (use `useCookie`)

- **Theme:** cookie `todo_theme`, value `light` or `dark`, default `light`. Any other
  value means `light`. The `todo-app` root element has `data-theme="light"` or
  `data-theme="dark"`. The `theme-toggle` button switches the theme and saves the cookie.
- **Owner:** `owner-input` + `save-owner` save the trimmed name in cookie `todo_owner`.
  Saving a blank name removes the cookie. `clear-owner` removes the cookie.
  `owner-heading` shows `<name>'s todos` (for example `Ana's todos`), or `My todos` when no
  owner is set. Names may contain spaces, non-ASCII letters, `;`, `=` and `&`, and must
  come back exactly as typed.

## 5. Archive in IndexedDB

- Database `todo-app`, **version 1**. In `onupgradeneeded`, create the object store
  `archive` with `keyPath: "id"` and an index named `archivedAt` on `archivedAt`.
- Record shape: `{ id, title, completed: true, archivedAt }`. `archivedAt` is stored as a
  real `Date` object (IndexedDB structured clone), not a string or number.
- `archive-status` shows `Loading` until the archive has been read on mount, then `Ready`.
  If IndexedDB is missing (`indexedDB` is `undefined`), `indexedDB.open` throws, or opening
  fails, show `Unavailable`. The rest of the app must still work.
- `archive-completed` is disabled unless the status is `Ready`. Clicking it writes every
  completed todo to the `archive` store in one `readwrite` transaction, keeping its `id`
  and `title`. Only after the transaction completes, remove those todos from
  `todo-app:todos` and show them in the archive.
- `archive-list` shows one `archive-item` per record, newest `archivedAt` first. Each item has
  `archive-title`, an `archive-restore` button and an `archive-delete` button.
  `archive-count` shows the number of records.
- **Restore:** delete the record from IndexedDB and append
  `{ id, title, completed: false }` to the todo list.
- **Delete:** delete the record from IndexedDB permanently.
- The archive must survive a reload, even if `localStorage` and `sessionStorage` were cleared.

## Required `data-testid`s (already in the seed)

`todo-app`, `owner-heading`, `owner-input`, `save-owner`, `clear-owner`, `theme-toggle`,
`new-todo`, `add-todo`, `todo-list`, `todo-item`, `todo-title`, `todo-toggle`, `todo-delete`,
`todo-count`, `filter-all`, `filter-active`, `filter-completed`, `archive-status`,
`archive-completed`, `archive-count`, `archive-list`, `archive-item`, `archive-title`,
`archive-restore`, `archive-delete`.
