# IndexedDB Schema Upgrade Tool

Build a React-based IndexedDB schema upgrade tool. It must manage
database versions, apply sequential object-store migrations, preserve
the previous committed schema when an upgrade fails, and handle
connections that block upgrades.

## Requirements

1. Implement the UI in `src/App.jsx`.
2. Implement database operations and migrations in `src/database.js`.
3. Use the browser's native IndexedDB API. Do not use localStorage or
   an alternative database library.
4. Use the database name entered by the user.
5. Support schema versions 1, 2, and 3.
6. Apply every missing migration sequentially when opening a newer
   version.
7. Never attempt to downgrade an existing database.
8. Handle blocked upgrades and version-change connections.
9. Close database connections when the component unmounts.
10. Report migration failures and preserve the last committed version.

## Schema migrations

### Version 1

Create object store `records` with:

- `keyPath: "id"`
- Non-unique index `category` on the `category` property.

### Version 2

- Create object store `settings` with `keyPath: "key"`.
- Add a non-unique `status` index to `records`.
- Migrate existing records by setting `status` to `"active"` when
  they do not already have a status.

### Version 3

- Create object store `audit` with `keyPath: "id"`.
- Add a non-unique `updatedAt` index to `records`.
- Migrate existing records by adding `normalizedTitle`, containing
  the lowercase, trimmed title.

Do not recreate existing stores or indexes during an upgrade.

## Transaction and rollback behavior

- Perform schema changes inside `onupgradeneeded` and its
  version-change transaction.
- Data migrations must use that same upgrade transaction.
- If any migration step fails, abort the upgrade transaction.
- Do not report the requested version as committed until the
  database open request succeeds.
- After a failed upgrade, reopening the database at the previous
  committed version must still work.
- Do not implement rollback by deleting the database or by attempting
  to open a lower version.

## Connection handling

- Handle `IDBOpenDBRequest.onblocked` and expose a blocked status.
- Set `db.onversionchange` on every successfully opened connection.
- When another connection requests a newer version, close the old
  connection and report that it was closed for an upgrade.
- Provide a way to close the current connection from the UI.
- Handle `IDBDatabase.onclose` where supported.

## Interface

Provide:

- Database name input: `data-testid="database-name"`.
- Target version selector: `data-testid="target-version"`.
- Open/upgrade button: `data-testid="upgrade-database"`.
- Close connection button: `data-testid="close-database"`.
- Current version display: `data-testid="current-version"`.
- Migration status: `data-testid="migration-status"`.
- Rollback status: `data-testid="rollback-status"`.
- Blocked status: `data-testid="blocked-status"`.
- Record title input: `data-testid="record-title"`.
- Record category input: `data-testid="record-category"`.
- Add record button: `data-testid="add-record"`.
- Records list: `data-testid="records-list"`.
- Error display: `data-testid="database-error"` when an error exists.

The UI must:

- Show the currently committed database version.
- Show migration progress or the name of the migration being applied.
- Show a clear success message after an upgrade commits.
- Show a rollback message after an upgrade transaction aborts.
- Show when an upgrade is blocked by another connection.
- Disable record operations when no database connection is open.
- Refresh the records list after adding a record.
- Display useful errors for invalid versions and database failures.

## Validation

- Opening a new database at version 1 creates the v1 schema.
- Opening it at version 3 applies v2 and v3 in order.
- Existing records receive the v2 and v3 migrated properties.
- Reopening an already upgraded database at its current version
  does not recreate stores or indexes.
- A failed migration leaves the previously committed version intact.
- A blocked upgrade becomes possible after the old connection closes.
- A connection closes when it receives a version-change event.

Keep all necessary UI styling in `src/App.jsx`. Do not add CSS files.
