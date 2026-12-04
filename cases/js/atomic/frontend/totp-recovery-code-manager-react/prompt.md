# TOTP Recovery Code Manager

Build a TOTP recovery-code management interface in `src/App.jsx` using React.

The interface must let users generate recovery codes, view them once, acknowledge that they have saved them, regenerate them, and track the usage state of previously generated codes.

## 1. Recovery-code status

On initial render, request:

`GET /api/totp/recovery-codes`

Successful response:

{
"codes": [
{
"id": "code-1",
"createdAt": "2026-12-01T10:00:00.000Z",
"usedAt": null
},
{
"id": "code-2",
"createdAt": "2026-12-01T10:00:00.000Z",
"usedAt": "2026-12-02T10:00:00.000Z"
}
],
"total": 2,
"remaining": 1,
"generatedAt": "2026-12-01T10:00:00.000Z"
}

Requirements:

- Display a loading state while the initial request is pending.
- Display the total number of codes, remaining codes, and used codes.
- Display each code's creation date and usage state.
- A code is `Used` when `usedAt` is not null; otherwise, it is `Available`.
- Never display plaintext recovery codes in the usage list.
- When no codes exist, display an empty state and allow the user to generate codes.
- If the request fails, display an error message.

## 2. Generate recovery codes

When no recovery codes exist, provide a Generate Codes action.

Request:

`POST /api/totp/recovery-codes/generate`

Successful response:

{
"codes": [
"ABCD-EFGH",
"IJKL-MNOP",
"QRST-UVWX"
],
"generatedAt": "2026-12-04T10:00:00.000Z"
}

Requirements:

- Display the returned plaintext codes in a one-time disclosure area.
- Clearly tell users to save the codes securely.
- Do not display plaintext codes anywhere outside this disclosure area.
- Provide an acknowledgment action indicating that the user has saved the codes.
- After acknowledgment, immediately hide and clear the plaintext codes.
- Do not redisplay acknowledged codes after a status refresh or component reload.
- Refresh the recovery-code status after successful generation.
- Show a success message after generation.
- Show an error message if generation fails.

## 3. Regenerate recovery codes

When recovery codes already exist, provide a Regenerate Codes action.

Before making the request, display a confirmation step explaining that all previously issued recovery codes will become invalid.

Confirmation request:

`POST /api/totp/recovery-codes/regenerate`

Successful response:

{
"codes": [
"YZAB-CDEF",
"GHIJ-KLMN",
"OPQR-STUV"
],
"generatedAt": "2026-12-04T11:00:00.000Z"
}

Requirements:

- Do not make the regeneration request before explicit confirmation.
- Provide a cancellation action that closes the confirmation step without making a request.
- On successful regeneration, display only the newly returned codes in the one-time disclosure area.
- Previously issued codes must no longer be treated as valid.
- Refresh the usage status after successful regeneration.
- Display a success message explaining that previous codes have been invalidated.
- If regeneration fails, preserve the previously loaded usage information and display an error.
- Do not display new plaintext codes when regeneration fails.

## 4. Request and state handling

- Use `fetch` for API requests.
- POST requests must use `Content-Type: application/json`.
- All API responses use JSON.
- For non-success HTTP responses, display a useful error message using the response's `message` or `error` field when available.
- Do not optimistically change recovery-code usage states.
- Prevent duplicate generation or regeneration requests while an operation is pending.
- Disable conflicting actions while a request is pending.
- Keep previously loaded status information visible when a generation or regeneration request fails.
- Handle malformed API responses without crashing the interface.
- Cancel the initial status request if the component unmounts.
- Do not update component state from a cancelled initial request.

## 5. One-time disclosure and security

- Keep plaintext recovery codes only in component memory while the disclosure is visible.
- Never store plaintext recovery codes in localStorage, sessionStorage, cookies, or URL parameters.
- Never include plaintext codes in the status list or usage summary.
- Clear plaintext codes immediately when the user acknowledges the disclosure.
- A new successful generation or regeneration must replace any currently displayed disclosure with the newly returned codes.
- Do not provide a mechanism to retrieve previously disclosed plaintext codes.

## 6. Required UI test IDs

Use these exact `data-testid` values:

| Element                       | Test ID                  |
| ----------------------------- | ------------------------ |
| Main container                | `recovery-code-manager`  |
| Initial loading state         | `loading-state`          |
| Error message                 | `error-message`          |
| Success message               | `success-message`        |
| Total code count              | `total-count`            |
| Remaining code count          | `remaining-count`        |
| Used code count               | `used-count`             |
| Usage list container          | `recovery-code-list`     |
| Individual usage row          | `recovery-code-item`     |
| Generate action               | `generate-codes`         |
| Regenerate action             | `regenerate-codes`       |
| Confirm regeneration          | `confirm-regeneration`   |
| Cancel regeneration           | `cancel-regeneration`    |
| One-time disclosure container | `one-time-disclosure`    |
| Individual disclosed code     | `generated-code`         |
| Disclosure acknowledgment     | `acknowledge-disclosure` |

Each usage row must expose its status as readable text: `Available` or `Used`.

## 7. Implementation constraints

- Implement the complete interface in `src/App.jsx`.
- Use React functional components and hooks.
- Keep styling in `App.jsx`; do not create a separate CSS file.
- Use accessible buttons, headings, status messages, and form controls where appropriate.
- Ensure the interface works in loading, empty, populated, success, error, confirmation, and disclosure states.
