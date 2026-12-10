# Todo form

Update `src/App.jsx` so the page has a working todo form.

Requirements:

- Keep the named export `App`, because `src/main.jsx` imports `{ App }`.
- Show a field labeled `Title`.
- Show a button named `Add`.
- If the title is empty or only spaces, show the text `Title is required` and do not add an item.
- If the title is valid, add it to a list. Each item must be a list item and must show the title.
- After a successful add, clear the Title field.
- Each item must have a button named `Remove`. Clicking it removes that item.
- A failed add must not remove the error when the title is still empty.
