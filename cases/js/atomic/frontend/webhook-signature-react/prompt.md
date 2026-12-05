# Webhook Signature Verification Lab

Build a React-based lab for generating and verifying webhook signatures
using HMAC-SHA256.

## Requirements

1. Provide inputs for:
   - Raw JSON payload
   - Shared secret
   - Unix timestamp in seconds
   - Signature header to verify
   - Timestamp tolerance in seconds

2. Generate an HMAC-SHA256 signature using the canonical message:

   `timestamp.payload`

3. Format generated signatures as:

   `t=<unix-seconds>,v1=<hex-signature>`

4. Allow users to verify a signature header:
   - Parse the timestamp and signature.
   - Reject malformed signature headers.
   - Reject timestamps outside the configured tolerance.
   - Reject timestamps too far in the future.
   - Recompute the HMAC-SHA256 signature.
   - Compare signatures without an early-exit character comparison.
   - Report whether verification succeeded or failed.

5. Implement replay protection:
   - A valid signature can be accepted only once during the current
     application session.
   - A repeated valid signature must be rejected as a replay.
   - Invalid signatures must not be recorded as consumed.

6. Generating a signature must populate the verification input so the
   user can test it immediately.

7. Display clear generation and verification feedback.

## Required test IDs

- `webhook-signature-lab`
- `payload-input`
- `secret-input`
- `timestamp-input`
- `tolerance-input`
- `signature-input`
- `generate-signature`
- `verify-signature`
- `generated-signature`
- `verification-result`

## Constraints

- Implement the application in `src/App.jsx`.
- Use the browser Web Crypto API.
- Use HMAC with SHA-256.
- Keep replay tracking in application memory; persistence is not required.
- Do not require a backend, external API, or additional package.
- Do not use Node.js crypto APIs in the browser implementation.
