# Signed URL Lifecycle Console

Build a React dashboard for generating and managing mock signed-link records, inspecting their expiry, revoking links, and validating whether a link is currently within its allowed access window.

Implement the application in `src/App.jsx`. Export a named `App` component and the following pure functions:

- `generateMockLinks(count, now)`
- `inspectLinkExpiry(link, now)`
- `validateLinkAccess(link, now)`

## Functional requirements

### 1. Mock link generation

- Generate a configurable number of mock signed-link records.
- Each record must include:
  - `id`
  - `url`
  - `resource`
  - `createdAt`
  - `notBefore`
  - `expiresAt`
  - `revoked`
- Use ISO date strings for timestamps.
- Generated records must have deterministic values for a given `count` and `now`.
- Include records with varied expiry and activation windows so the dashboard can demonstrate different lifecycle states.
- The UI must allow generating a new set of records.

### 2. Expiry inspection

`inspectLinkExpiry(link, now)` must return an object containing:

- `status`: one of `NOT_YET_VALID`, `ACTIVE`, `EXPIRED`, or `REVOKED`
- `remainingMs`: milliseconds until expiry, or `0` when expired or revoked
- `isExpired`: boolean
- `isRevoked`: boolean

Apply status precedence in this order: revoked, not yet valid, expired, active. The access window includes `notBefore` and excludes `expiresAt`.

### 3. Access validation

`validateLinkAccess(link, now)` must return:

- `allowed`: boolean
- `reason`: a readable explanation
- `status`: the lifecycle status from `inspectLinkExpiry`

Access is allowed only when the link is not revoked and `now` is at or after `notBefore` and strictly before `expiresAt`.

### 4. Revocation

- Each link must have a revoke action.
- Revoking a link must update its state immediately.
- A revoked link must remain revoked when the UI clock or validation time changes.
- Revocation must prevent access even if the expiry time is in the future.
- Already revoked links must not be revocable again.

### 5. Dashboard

Display:

- A configurable generation count and a generate action.
- A summary of total, active, not-yet-valid, expired, and revoked links.
- A list of generated links with resource, URL, creation time, activation time, expiry time, lifecycle status, and remaining time.
- A per-link access validation action.
- A per-link revoke action.
- A current-time control that allows lifecycle states to be inspected at a chosen timestamp.

Use these exact test IDs:

- `signed-url-lifecycle-console`
- `link-count`
- `generate-links`
- `current-time`
- `lifecycle-summary`
- `total-links`
- `active-links`
- `not-yet-valid-links`
- `expired-links`
- `revoked-links`
- `signed-url-list`
- `signed-url-row-<link-id>`
- `link-status-<link-id>`
- `validate-link-<link-id>`
- `revoke-link-<link-id>`
- `access-validation-result`

The validation result must identify the link and explain why access is allowed or denied.

## Constraints

- Use only React and browser-native APIs.
- Keep styling in `src/App.jsx`; do not create separate CSS files.
- Handle invalid generation counts and invalid timestamps with a visible error.
- Keep the pure functions deterministic and avoid mutating input records.
- Do not perform real signing, network requests, or cryptographic verification. All links are mock records.
