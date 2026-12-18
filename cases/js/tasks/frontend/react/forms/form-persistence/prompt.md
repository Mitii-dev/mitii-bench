Investigate and fix the Electrician contact persistence failure.

- **Form:** `data-testid="contact-form"`
- **Fields:** Name, Phone, Email, Category.
- **Logs:** Inspect `seed/contact-events.json` to trace the failed Electrician submissions.
- **Code:** Trace the save and retrieval flow in `src/App.jsx` and `src/contact-logic.jsx`.

Identify why the contact cannot be found after saving, then fix the underlying issue.

Also ensure:

- The saved Electrician contact is restored when the app mounts again.
- Successful submissions display a status using `data-testid="contact-status"`.
- The submit button uses `data-testid="contact-submit"`.

Keep the fix focused on Electrician persistence. Do not change unrelated validation or category behavior.
