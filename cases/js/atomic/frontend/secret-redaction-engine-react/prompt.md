# Sensitive Data Redaction Tool

Build a React application that detects and redacts configured sensitive values from logs and plain text while preserving the surrounding safe context.

Implement the application in `src/App.jsx`.

## Required functionality

### Input

- Provide a multiline text area for entering logs or arbitrary text.
- Provide a multiline input for custom secrets, with one secret per line.
- Do not modify the original input when generating redacted output.

### Configurable detection rules

Provide independently configurable rules for:

- API keys and access tokens
- JWT tokens
- Passwords and secrets in key-value assignments
- Credit card numbers
- PEM private keys

All rules must be enabled by default. Disabling a rule must prevent that rule from redacting matching values.

Custom secrets must be detected and redacted independently of the built-in rules.

### Redaction behavior

- Replace detected values with a descriptive placeholder, such as `[REDACTED:API_KEY]`.
- Use the corresponding category in each placeholder.
- Redact every occurrence of a configured secret.
- Preserve safe text, log messages, timestamps, field names, and surrounding context.
- Avoid redacting ordinary text that does not match an enabled rule.
- Do not mutate the original input.
- Avoid duplicate redactions when multiple detection rules overlap.

### Results

- Provide a redacted output section.
- Show the total number of redactions.
- Show redaction counts grouped by category.
- Show an appropriate empty state when no secrets are detected.
- Provide a clear action that resets the input, custom secrets, and results.

### Required test IDs

- `secret-redaction-engine`
- `source-text`
- `custom-secrets`
- `rule-api-key`
- `rule-jwt`
- `rule-password`
- `rule-credit-card`
- `rule-private-key`
- `redact-button`
- `clear-button`
- `redacted-output`
- `redaction-total`
- `redaction-summary`
- `redaction-empty-state`

### Required exports

Export the following named members from `src/App.jsx`:

- `App`
- `detectSecrets(text, rules, customSecrets)`
- `redactText(text, rules, customSecrets)`

`detectSecrets` must return detected secret matches with their category and positions.

`redactText` must return an object containing:

- `redactedText`
- `counts` — redaction count grouped by category
- `totalRedactions`

Both functions must be deterministic and must not mutate their input.

## Implementation constraints

- Use React with JavaScript.
- Implement the interface and styling in `src/App.jsx`.
- Do not add external dependencies.
- Ensure the interface works with empty input and multiple secret occurrences.
