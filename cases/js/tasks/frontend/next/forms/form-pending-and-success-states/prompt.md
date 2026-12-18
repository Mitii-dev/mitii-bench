Build a form that handles different states during server submission.

- Add an Email field and a Submit button.
- Show "Submitting..." while the request is in progress and disable the button.
- Show "Submission successful" when the submission succeeds.
- Show "Something went wrong. Please try again." when the submission fails.
- Use `fail@example.com` to simulate a failed server submission. Other email values should succeed.

Handle the submission on the server using a Next.js Server Action.
