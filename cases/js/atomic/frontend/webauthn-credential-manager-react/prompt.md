# WebAuthn Credential Manager

## Goal

Build a passkey management interface that allows users to register, list, rename, and revoke WebAuthn credentials.

Implement the feature in `src/App.jsx` using React and the browser WebAuthn API.

## Browser capability

Before enabling registration, check that:

- The page is running in a secure context (`window.isSecureContext`).
- `window.PublicKeyCredential` is available.
- `navigator.credentials.create` is available.

Show a visible capability status using `data-testid="browser-capability"`.

If WebAuthn is unavailable, disable registration and explain why. Do not attempt to invoke WebAuthn APIs in an unsupported environment.

## API contract

All backend requests must use `fetch`.

### 1. Retrieve registration options

Send:

- Method: `POST`
- URL: `/api/webauthn/registration/options`
- Header: `Content-Type: application/json`
- Body: `{}`

Successful response:

{
"challenge": "base64url-encoded-challenge",
"rp": {
"name": "Example",
"id": "example.com"
},
"user": {
"id": "base64url-user-id",
"name": "user@example.com",
"displayName": "Example User"
},
"pubKeyCredParams": [
{ "type": "public-key", "alg": -7 }
],
"timeout": 60000,
"attestation": "none",
"excludeCredentials": []
}

Convert the challenge, user ID, and credential descriptor IDs from base64url strings to ArrayBuffers before calling `navigator.credentials.create`.

### 2. Create a credential

Call:

`navigator.credentials.create({ publicKey: options })`

Handle a cancelled ceremony, unavailable authenticator, invalid state, and other browser errors without crashing the application.

Serialize the returned credential for the backend. Include:

- `id`
- `rawId` as base64url
- `type`
- `response.clientDataJSON` as base64url
- `response.attestationObject` as base64url
- `response.getTransports()` when available

Do not expose credential binary data in the UI.

### 3. Verify and save the credential

Send:

- Method: `POST`
- URL: `/api/webauthn/registration/verify`
- Header: `Content-Type: application/json`

Body:

{
"id": "credential-id",
"rawId": "base64url-credential-id",
"type": "public-key",
"response": {
"clientDataJSON": "base64url-client-data",
"attestationObject": "base64url-attestation",
"transports": ["internal"]
}
}

A successful response:

{
"credential": {
"id": "credential-123",
"name": "New passkey",
"createdAt": "2026-01-01T12:00:00.000Z",
"transports": ["internal"]
}
}

Only add a credential to the list after the backend confirms successful verification.

### 4. List credentials

Send:

- Method: `GET`
- URL: `/api/webauthn/credentials`

Successful response:

{
"credentials": [
{
"id": "credential-123",
"name": "Work laptop",
"createdAt": "2026-01-01T12:00:00.000Z",
"transports": ["internal"]
}
]
}

Render the credentials in a list with `data-testid="credential-list"`.

Each credential must show its name, creation date, and available transport information.

Show an empty state when no credentials exist.

### 5. Rename a credential

Each credential must have a rename action.

Send:

- Method: `PATCH`
- URL: `/api/webauthn/credentials/:id`
- Header: `Content-Type: application/json`
- Body: `{ "name": "Updated name" }`

The server returns:

{
"credential": {
"id": "credential-123",
"name": "Updated name",
"createdAt": "2026-01-01T12:00:00.000Z",
"transports": ["internal"]
}
}

Update the list only after the server confirms the rename.

Reject blank names. Trim leading and trailing whitespace.

### 6. Revoke a credential

Each credential must have a revoke action.

Send:

- Method: `DELETE`
- URL: `/api/webauthn/credentials/:id`

A successful response returns HTTP 200 or 204.

Remove the credential from the list only after the server confirms revocation.

## UI requirements

Provide:

- Browser capability status: `data-testid="browser-capability"`.
- Registration button: `data-testid="register-passkey"`.
- Credential list: `data-testid="credential-list"`.
- Empty state: `data-testid="empty-credentials"`.
- Error message: `data-testid="error-message"`.
- Success message: `data-testid="success-message"`.

Each credential row must use:

`data-testid="credential-{id}"`

Each row must include:

- Credential name.
- Creation date.
- Transport information.
- Rename button: `data-testid="rename-{id}"`.
- Revoke button: `data-testid="revoke-{id}"`.

Use an inline rename input and save/cancel controls. Prevent blank names and duplicate submissions while a rename is in progress.

## Error handling

Display actionable messages for:

- Unsupported browser or insecure context.
- User cancellation (`NotAllowedError`).
- Invalid authenticator state (`InvalidStateError`).
- Missing or malformed registration options.
- Registration verification failure.
- Credential-list loading failure.
- Rename failure.
- Revocation failure.
- Network errors and unexpected server responses.

Do not display raw credential binary data, challenges, or authenticator response objects.

## Lifecycle and concurrency

- Prevent multiple registration ceremonies from starting simultaneously.
- Prevent duplicate rename or revoke requests for the same credential.
- Disable actions while their corresponding request is in progress.
- Use `AbortController` for cancellable backend requests.
- Abort outstanding backend requests when the component unmounts.
- Ignore stale responses after unmount.
- Do not treat a browser ceremony cancellation as a successful registration.
- Refresh the credential list after a successful registration, rename, or revocation.

## Implementation constraints

- Use React functional components and hooks.
- Implement everything in `src/App.jsx`.
- Use the browser WebAuthn API and Fetch API.
- Do not add external dependencies.
- Keep component styling in `App.jsx`.
