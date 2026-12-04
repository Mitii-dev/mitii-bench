# JWT Inspection Workbench

Build a React application that decodes and inspects JSON Web Tokens (JWTs), validates their structure, evaluates time-based claims, and explains common inspection failures.

Implement the application in `src/App.jsx`.

## Required functionality

### Token input

- Provide a multiline or single-line input for a JWT.
- Provide an inspect action.
- Provide a clear action that resets the input and inspection results.
- Do not inspect an empty token.

### JWT decoding

- Split the token into its three dot-separated segments.
- Decode the Base64URL-encoded header and payload.
- Parse both decoded segments as JSON objects.
- Display the decoded header and payload in readable JSON format.
- Display the signature segment without attempting to decode it as JSON.

### Structural validation

Validate and report:

- Exactly three token segments.
- Non-empty header and payload segments.
- Valid Base64URL encoding.
- Valid JSON in the header and payload.
- Header and payload must be JSON objects, not arrays or primitive values.
- A missing or empty signature must be reported as an unsecured or unsigned token.

### Claim inspection

Inspect the following registered claims when present:

- `exp`: report whether the token is expired using the current time.
- `nbf`: report whether the token is not yet valid.
- `iat`: display the issued-at timestamp.

Handle missing or non-numeric time claims without crashing.

### Failure explanations

Display clear explanations for common problems, including:

- Empty token.
- Incorrect number of segments.
- Invalid Base64URL data.
- Invalid JSON.
- Invalid header or payload structure.
- Expired token.
- Token not yet valid.
- Missing or empty signature.

Do not claim that a token is authentic or cryptographically verified. Decoding a JWT does not verify its signature.

### Required test IDs

- `jwt-inspection-workbench`
- `jwt-input`
- `inspect-button`
- `clear-button`
- `jwt-inspection-result`
- `token-status`
- `header-section`
- `payload-section`
- `signature-section`
- `claim-exp`
- `claim-nbf`
- `claim-iat`
- `inspection-errors`
- `inspection-warnings`

### Required exports

Export the following named members from `src/App.jsx`:

- `App`
- `inspectJwt(token, now)`

`inspectJwt` must return a deterministic inspection result for the supplied token and timestamp. Its result must include:

- `valid`: whether the token passed structural validation.
- `header`: decoded header object or `null`.
- `payload`: decoded payload object or `null`.
- `signature`: signature segment or an empty string.
- `errors`: array of structural or parsing errors.
- `warnings`: array of security or claim warnings.
- `claims`: inspection results for `exp`, `nbf`, and `iat`.

The `now` argument is an optional Unix timestamp in milliseconds. When omitted, use the current time.

## Implementation constraints

- Use React with JavaScript.
- Implement UI and styling in `src/App.jsx`.
- Do not add external dependencies.
- Do not make network requests.
- Do not perform cryptographic signature verification.
