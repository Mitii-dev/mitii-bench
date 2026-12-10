# Notes board

Update `src/App.jsx` so the page can save notes and search them.

Requirements:

- Keep the named export `App`, because `src/main.jsx` imports `{ App }`.
- Show a field labeled `Note`.
- Show a button named `Save`.
- Saving a non-empty note adds it to a list. Each note is a list item and shows the note text.
- Ignore a save when the note is empty or only spaces.
- Show a field labeled `Search`.
- Search filters the visible notes by title text, ignoring case.
- An empty search shows every saved note.
