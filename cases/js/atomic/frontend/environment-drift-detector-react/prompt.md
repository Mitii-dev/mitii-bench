# Environment Configuration Drift Detector

Build a React component that compares two environment configuration files and identifies configuration drift.

## Requirements

Implement the feature in `src/App.jsx` and export a named `App` component.

### Input

- Provide a textarea for a reference environment configuration.
- Provide a textarea for a comparison environment configuration.
- Each input uses `.env` syntax: one `KEY=VALUE` assignment per line.
- Ignore blank lines and lines beginning with `#`.
- Support an optional `export ` prefix before a key.
- Trim whitespace around keys and values.
- Support single-quoted and double-quoted values, removing the surrounding quotes.
- Treat values as strings. An empty value is valid.
- Reject malformed assignments, invalid keys, and duplicate keys. Keys must match `[A-Za-z_][A-Za-z0-9_]*`.
- Display a useful validation error identifying the input and line number.

### Drift detection

Compare keys from both configurations using the reference configuration as the baseline.

Classify every key into exactly one status:

- `Matching`: present in both configurations with identical values.
- `Different`: present in both configurations with different values.
- `Missing in comparison`: present in the reference but absent from the comparison.
- `Extra in comparison`: absent from the reference but present in the comparison.

Compare values exactly after parsing and trimming. Sort results alphabetically by key.

### Secret masking

Treat a key as sensitive when its name contains any of these terms, case-insensitively:

- `secret`
- `token`
- `password`
- `api_key` or `apikey`
- `private_key` or `privatekey`
- `credential`
- `auth`

Mask sensitive values in all comparison results using `••••••`. Never render the original sensitive value in the results, including when the values differ or a key is missing from one side.

Masking must not affect comparison: determine whether values match using their original parsed values.

### Results

- Show total keys, matching keys, different keys, missing keys, and extra keys.
- Show one result row per key.
- Each row displays the key, status, reference value, and comparison value.
- Use `—` when a value is absent.
- Sensitive values must be rendered with `data-testid="secret-value"`.
- Provide a clear validation error when either input is invalid.
- Do not show stale results after a failed comparison.

### Required test IDs

Use these exact IDs:

- `environment-drift-detector`
- `reference-config`
- `comparison-config`
- `compare-environments`
- `comparison-error`
- `drift-results`
- `total-keys`
- `matching-count`
- `different-count`
- `missing-count`
- `extra-count`
- `drift-row`
- `drift-key`
- `drift-status`
- `reference-value`
- `comparison-value`
- `secret-value`

### Constraints

- Implement everything in `src/App.jsx`.
- Use local React state only.
- Do not add a backend, external service, or persistent storage.
- Keep the interface focused on comparing the two configurations.
