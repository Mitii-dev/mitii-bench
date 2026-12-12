Build a form with Name and Email fields.

- Name is required.
- Email is required and must be a valid email address.
- Validate the submitted values on the server using a Next.js Server Action in `app/actions.js`.
- Show an error next to each field that needs attention.
- If the form is submitted with empty fields, show an error for both fields.
- If the email is invalid, show an error for the email field.
- Show a success message when the form is submitted with valid values.

Keep the validation on the server, not only in the browser.
