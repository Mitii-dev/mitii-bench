# Notes API

Update `src/index.js` so the server exposes a notes API.

Keep `GET /health` returning status 200.

Add these routes:

- `POST /notes` with JSON `{ "title": "..." }`
  - Reject a missing, empty, or whitespace-only title with status `400`.
  - Otherwise create a note and return status `201` with JSON that includes `id` and `title`.
- `GET /notes` returns status `200` and a JSON array of notes.
- `GET /notes/:id` returns the note, or status `404` when it does not exist.
- `PATCH /notes/:id` updates `title`.
  - Return status `200` and the updated note.
  - Return status `404` when the note does not exist.
  - Reject an empty title with status `400`.
- `DELETE /notes/:id` removes the note and returns status `204`.
  - Return status `404` when the note does not exist.

The server must listen on `process.env.PORT`.
