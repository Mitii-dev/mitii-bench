# Todo board

Build a small todo board that stores todos in SQLite and shows them on the home page.

Keep `GET /health` returning status 200.

The home page at `/` must:

- Show a field labeled `Title`.
- Show a button named `Add`.
- Send a new todo to the API when Add is used.
- Show saved todos as list items with the todo title.
- Ignore an empty or whitespace-only title.

The API must:

- `POST /todos` creates a todo from JSON `{ "title": "..." }` and stores it in the `todos` table.
- `GET /todos` returns the saved todos as a JSON array.

Use the existing database helper in `src/db.js`. The database file is `db.sqlite` unless `DB_PATH` is set.

The server must listen on `process.env.PORT`.
Serve the page from `src/public/index.html` or from the route you choose, as long as `/` shows the board.
