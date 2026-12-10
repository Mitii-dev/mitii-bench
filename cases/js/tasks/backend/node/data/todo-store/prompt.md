# Todo store

Update `src/index.js` so todos are stored in the existing SQLite database from `src/db.js`.

Keep `GET /health` returning status 200.

The database already has a `todos` table with `id`, `title`, and `done`.

Add these routes:

- `POST /todos` with JSON `{ "title": "..." }`
  - Reject a missing, empty, or whitespace-only title with status `400`.
  - Store the todo with `done` set to false.
  - Return status `201` with JSON that includes `id`, `title`, and `done`.
- `GET /todos` returns status `200` and a JSON array of todos.
- `GET /todos/:id` returns the todo, or status `404` when it does not exist.
- `PATCH /todos/:id` can update `title` and `done`.
  - Return status `200` and the updated todo.
  - Return status `404` when the todo does not exist.
  - In JSON responses, `done` must be `true` or `false`.
- `DELETE /todos/:id` removes the todo and returns status `204`.
  - Return status `404` when the todo does not exist.

The server must listen on `process.env.PORT`.
The database file is `db.sqlite` unless `DB_PATH` is set.
