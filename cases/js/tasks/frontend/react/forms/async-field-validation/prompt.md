Add an email availability check to the form.

- Check the email asynchronously when the user leaves the field.
- Use `taken@example.com` as an unavailable email. Treat other valid email addresses as available.
- Show `Checking email...` while the check is running.
- Show `Email is already taken` or `Email is available` after the check.
- Don't check empty or invalid email addresses.
- Clear the previous result when the email changes.

Simulate the check locally. No API or external service is needed.

Implement this in `src/App.jsx` using the existing React starter.