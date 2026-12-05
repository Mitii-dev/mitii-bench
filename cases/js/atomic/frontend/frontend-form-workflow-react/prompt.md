# Form Workflow

Build a multi-step business form in `src/App.jsx` using the provided React starter.

The form must support asynchronous validation, draft persistence and recovery, dirty-state protection, server-side errors, reset confirmation, file attachments, and accessible error reporting.

## 1. Multi-step form

Create three steps:

1. Business Details
   - Business name
   - Business type
   - Company size

2. Contact Details
   - Full name
   - Email address
   - Phone number

3. Review & Submit
   - Display all entered values.
   - Display selected attachments.
   - Allow returning to previous steps to edit values.

Provide Previous and Continue controls. Do not allow progression when the current step has validation errors. Preserve entered values when navigating between steps.

Display the current step and total number of steps.

## 2. Field validation

Validate required fields and their formats.

- Business name, business type, company size, full name, email, and phone are required.
- Email must have a valid email format.
- Phone must contain 7–15 digits after removing spaces and common separators.
- Validate email asynchronously when the email field loses focus.
- Show a validating state while the asynchronous check is running.
- The email `taken@example.com` must produce an availability error.
- Prevent stale asynchronous validation results from overwriting newer input.
- Clear a field's error when that field becomes valid.

## 3. Autosave and draft recovery

- Automatically save changed form values and attachment metadata to localStorage after 500ms of inactivity.
- Use the key `form-workflow-react`.
- Display saving, saved, and save-failed states.
- Restore a previously saved draft after a reload.
- Ask the user whether to recover or discard an existing draft.
- Recover must restore all saved field values and attachment metadata.
- Discard must remove the saved draft and start with an empty form.
- Do not overwrite an unconfirmed draft before the user chooses recover or discard.
- Handle malformed stored data without crashing.

## 4. Dirty-state protection

- Track whether the form has unsaved changes.
- Display an unsaved-changes indicator.
- Register a `beforeunload` warning while the form is dirty.
- Provide a Leave Form action.
- When dirty, ask for confirmation before leaving the form.
- Allow the user to cancel leaving or explicitly leave.
- Remove the unload listener when the form is clean or unmounted.

## 5. Server submission

- Submit the complete form asynchronously.
- Display a submitting state and prevent duplicate submissions.
- The email `server-error@example.com` must simulate a server response with a field-level email error.
- On server failure, preserve the user's input and display the returned error in the relevant field and error summary.
- On success, display a success message and clear the saved draft.
- Do not treat client-side validation as a successful server submission.

## 6. Reset confirmation

- Provide a Reset Form action.
- Ask for confirmation before clearing values or attachments.
- Cancel must preserve the form.
- Confirm must clear the form, validation errors, attachments, history of dirty state, and saved draft.

## 7. File attachments

- Accept PDF, PNG, JPG, and JPEG files.
- Limit each file to 5 MB.
- Allow multiple attachments.
- Display each selected filename and file size.
- Allow removing individual attachments.
- Reject unsupported file types and oversized files with a visible error.
- Preserve attachment metadata in drafts; actual file contents do not need to survive a reload.

## 8. Accessible error summary

- Display an error summary with `data-testid="error-summary"`.
- Use an accessible heading and list of errors.
- Associate field errors with their corresponding inputs using `aria-describedby`.
- Set `aria-invalid` on invalid fields.
- Provide an accessible live region for validation and submission status.
- Allow an error-summary entry to focus its corresponding field.

## 9. Required test IDs

Use these exact IDs:

- `form-workflow`
- `step-indicator`
- `business-name`
- `business-type`
- `company-size`
- `full-name`
- `email`
- `phone`
- `previous-button`
- `continue-button`
- `submit-button`
- `reset-button`
- `leave-button`
- `leave-confirmation`
- `confirm-leave-button`
- `cancel-leave-button`
- `reset-confirmation`
- `confirm-reset-button`
- `cancel-reset-button`
- `autosave-status`
- `dirty-indicator`
- `draft-recovery`
- `recover-draft-button`
- `discard-draft-button`
- `email-validation-status`
- `attachment-input`
- `attachment-list`
- `attachment-error`
- `error-summary`
- `submission-status`

## 10. Implementation constraints

- Implement the application in `src/App.jsx`.
- Keep styling in the component; do not create a separate CSS file.
- Use accessible labels, semantic buttons, and form controls.
- Do not require a real backend or external services.
- Make asynchronous validation and submission deterministic.
- Clean up timers, asynchronous work, and event listeners.
- Handle malformed localStorage data and failed persistence without crashing.
