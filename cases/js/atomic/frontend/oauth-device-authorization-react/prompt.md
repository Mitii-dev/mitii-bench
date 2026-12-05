# OAuth Device Authorization Flow

## Goal

Build a device authorization login interface that implements the OAuth 2.0 Device Authorization Grant (RFC 8628).

Implement the feature in `src/App.jsx` using React.

## API contract

Use the following endpoints. All requests must use `fetch`.

### 1. Request a device code

Send:

- Method: `POST`
- URL: `/api/oauth/device/code`
- Header: `Content-Type: application/json`
- Body: `{}`

Successful response:

{
"device_code": "device-code-value",
"user_code": "ABCD-EFGH",
"verification_uri": "https://example.com/device",
"expires_in": 600,
"interval": 5
}

The response fields mean:

- `device_code`: secret identifier used only for token polling.
- `user_code`: code displayed to the user.
- `verification_uri`: URL where the user authorizes the device.
- `expires_in`: device-code lifetime in seconds.
- `interval`: minimum polling interval in seconds.

Validate the response before starting polling. Invalid or incomplete responses must produce a visible error state.

### 2. Poll for authorization

Send:

- Method: `POST`
- URL: `/api/oauth/device/token`
- Header: `Content-Type: application/json`
- Body:

{
"grant_type": "urn:ietf:params:oauth:grant-type:device_code",
"device_code": "device-code-value"
}

Do not expose the device code in the rendered UI.

Wait for the server-provided `interval` before the first token request. Do not poll more frequently than the current interval.

Handle these responses:

| HTTP status | Response error          | Required behavior                                       |
| ----------- | ----------------------- | ------------------------------------------------------- |
| 200         | Access token returned   | Mark authorization successful                           |
| 400 or 202  | `authorization_pending` | Continue polling at the current interval                |
| 429         | `slow_down`             | Increase the polling interval by 5 seconds and continue |
| 403         | `access_denied`         | Stop polling and show denial                            |
| 400         | `expired_token`         | Stop polling and show expiry                            |

A successful token response contains:

{
"access_token": "access-token-value",
"token_type": "Bearer",
"expires_in": 3600
}

Do not display the access token.

Network errors and HTTP 5xx responses must not terminate an otherwise valid authorization session. Retry at the current polling interval while the device code remains valid.

Unexpected non-retryable responses must stop polling and show a visible error.

## UI requirements

Build a readable device login interface containing:

- A button with `data-testid="start-authorization"`.
- A user code displayed with `data-testid="user-code"`.
- A verification link with `data-testid="verification-link"`.
- A status message with `data-testid="authorization-status"`.
- A polling interval display with `data-testid="polling-interval"`.
- A restart button with `data-testid="restart-authorization"` when a session has finished or failed.

The verification link must open in a new tab and use `rel="noopener noreferrer"`.

Display meaningful status messages for:

- Idle
- Requesting a device code
- Waiting for user authorization
- Polling after a pending response
- Increased polling interval after `slow_down`
- Authorization denied
- Device code expired
- Authorization successful
- Request or protocol error

Do not render the device code or access token.

## Timing and lifecycle requirements

- Use the server-provided polling interval; do not hardcode the initial interval.
- The first token request must wait for the initial interval.
- On `slow_down`, add exactly 5 seconds to the current interval. Subsequent polling must use the increased interval.
- Stop polling when the device code expires, is denied, or succeeds.
- Do not schedule additional polls after a terminal state.
- Prevent overlapping token requests.
- Starting a new authorization session must cancel timers and requests from the previous session.
- Abort outstanding requests and clear timers when the component unmounts.
- Ignore responses from an obsolete authorization session.
- Never poll after the device-code expiry deadline.

## Implementation constraints

- Implement in `src/App.jsx`.
- Use React functional components and hooks.
- Use the browser Fetch API.
- Do not add external dependencies.
- Keep all component styling in `App.jsx`.
