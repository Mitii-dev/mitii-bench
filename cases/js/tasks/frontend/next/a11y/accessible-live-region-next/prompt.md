Implement accessible asynchronous status announcements in `app/page.jsx`.

Requirements:

- Provide a button labeled "Save changes".
- When the user clicks the button, begin an asynchronous save operation.
- Display `Saving changes...` while the save operation is in progress.
- Display `Changes saved.` when the operation completes successfully.
- Use a persistent element with `role="status"` for both announcements.
- The status region must exist before the save operation begins.
- Keep the status region mounted while its content changes.
- Use a Client Component where necessary for interactive behavior.
- Do not add external dependencies.
