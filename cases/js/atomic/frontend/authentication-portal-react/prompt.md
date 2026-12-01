# Authentication Portal

Build a complete authentication portal in React that demonstrates sign-in, multi-factor authentication, passkey authentication, recovery codes, session management, protected routes, and multi-tab logout.

## 1. Sign-in

- Display an email and password sign-in form.
- Validate required fields and email format.
- Show a clear error for invalid credentials.
- Prevent duplicate submissions while authentication is processing.
- Provide a retry action after a failed attempt.
- Include a passkey sign-in option.
- Use these demo credentials:
  - Email: `demo@example.com`
  - Password: `SecurePass123!`
- Successful password authentication must proceed to the MFA challenge.

## 2. Multi-factor authentication

- Display an MFA challenge after successful password authentication.
- Accept the demo verification code `123456`.
- Reject invalid or empty codes with a visible error.
- Allow the user to retry verification.
- Do not grant protected access before successful verification.
- Provide a way to return to the sign-in screen.

## 3. Passkey authentication

- Provide a separate passkey sign-in action.
- Simulate a successful passkey authentication without requiring a real WebAuthn server.
- Provide a visible failure state and retry action for passkey authentication.
- A successful passkey flow must establish an authenticated session.
- Do not treat a passkey button click as successful if the simulated operation fails.

## 4. Recovery codes

- Allow users to switch from the MFA challenge to recovery-code verification.
- Provide one demo recovery code: `RECOVER-2026-ALPHA`.
- A valid recovery code must establish an authenticated session.
- Reject invalid and previously used recovery codes.
- Recovery codes must be single-use and their consumed state must persist.

## 5. Session management

- Create a session after successful authentication.
- Persist the session and its expiration timestamp in localStorage.
- Set the session lifetime to five minutes.
- Display the current session status and remaining time.
- Automatically expire the session when its expiration time is reached.
- Remove the session and return the user to the sign-in screen after expiry.
- Display a clear session-expired message.
- Provide a manual logout action.
- Restore a valid session after a page refresh.
- Do not restore an expired or malformed session.

## 6. Multi-tab logout

- When a user logs out in one tab, other open tabs must also become unauthenticated.
- Use the browser storage event to synchronize logout.
- Remove persisted session data when logout occurs.
- Do not allow a stale tab to continue displaying protected content after logout.

## 7. Protected routes

Provide two protected application views:

- Dashboard
- Account

Requirements:

- Authenticated users can navigate between the protected views.
- Unauthenticated users must not access either view.
- Attempting to open a protected view without a valid session must return the user to sign-in.
- Refreshing a protected view must preserve access only when the session is valid.
- Logout and session expiry must immediately remove access to protected views.

## 8. Failure and retry states

- Show clear errors for invalid credentials, MFA codes, and recovery codes.
- Show a failure state when passkey authentication fails.
- Provide retry actions where applicable.
- Prevent empty form submissions.
- Keep errors associated with the relevant authentication step.
- Clear stale errors when the user retries or changes authentication steps.
- Avoid leaving the application in a permanent loading state.

## 9. Persistence and safety

- Persist session information and consumed recovery-code state in localStorage.
- Handle missing, malformed, or unavailable localStorage without crashing.
- Do not store the user's password.
- Do not expose protected content before authentication succeeds.
- Clean up timers and event listeners when components unmount.

## Required data-testid values

Use these exact values:

- `authentication-portal`
- `signin-form`
- `email-input`
- `password-input`
- `signin-submit`
- `signin-error`
- `mfa-challenge`
- `mfa-code`
- `mfa-submit`
- `mfa-error`
- `passkey-signin`
- `recovery-toggle`
- `recovery-code`
- `recovery-submit`
- `protected-dashboard`
- `protected-account`
- `session-status`
- `session-expired`
- `session-logout`
- `logout-button`
- `retry-signin`

## Demo behavior

Use the following deterministic values so the application can be tested without a backend:

| Feature          | Demo value           |
| ---------------- | -------------------- |
| Email            | `demo@example.com`   |
| Password         | `SecurePass123!`     |
| MFA code         | `123456`             |
| Recovery code    | `RECOVER-2026-ALPHA` |
| Session lifetime | 5 minutes            |

Passkey authentication must be simulated locally. Do not require a real authenticator, external API, or WebAuthn server.

## Implementation

- Use the `react-js` starter.
- Implement the application in `src/App.jsx`.
- Keep styling in the main component; do not create a separate CSS file.
- Use accessible labels, semantic HTML, and keyboard-accessible controls.
- Keep the interface usable on desktop and mobile.
