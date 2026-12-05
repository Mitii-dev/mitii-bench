# Dependency License Audit UI

Build a React dependency license audit interface in `src/App.jsx`.

## Core behavior

Create an interface that accepts a dependency inventory as JSON, evaluates each dependency's license against a built-in license policy, and identifies policy conflicts.

Each dependency has this shape:

{
"name": "example-package",
"version": "1.2.0",
"license": "MIT"
}

The inventory must be a JSON array. Each entry must contain non-empty string values for `name`, `version`, and `license`.

## License policy

Classify these licenses:

- Allowed: MIT, ISC, BSD-2-Clause, BSD-3-Clause, 0BSD, Apache-2.0
- Review: MPL-2.0, LGPL-2.1-only, LGPL-3.0-only, EPL-2.0
- Prohibited: GPL-2.0-only, GPL-3.0-only, AGPL-3.0-only, SSPL-1.0
- Unknown: any unrecognized identifier

Support SPDX expressions containing identifiers, parentheses, `AND`, and `OR`.

Expression evaluation must follow these rules:

- `A AND B`: the result is the most restrictive classification among both operands.
- `A OR B`: the result is the least restrictive classification among both operands, because either license option may be selected.
- Classification precedence from least to most restrictive is Allowed, Unknown, Review, Prohibited.
- Invalid or unsupported expressions must be classified as Unknown rather than crashing the audit.

## Interface requirements

1. Display a preloaded sample dependency inventory in an editable JSON textarea.
2. Provide an Audit Dependencies action that validates and audits the current JSON.
3. Display a clear validation error for malformed JSON, a non-array value, or invalid dependency entries.
4. Display summary counts for total dependencies, allowed, review, prohibited, and unknown.
5. Display each dependency's name, version, license expression, and classification.
6. Identify prohibited dependencies and unknown licenses as policy conflicts.
7. Provide filters for All, Conflicts, and Unknown dependencies.
8. Re-audit when the user submits updated inventory data.
9. Show an empty state when the selected filter has no matching dependencies.
10. Do not silently discard invalid dependency entries.

## Required test IDs

Use these exact IDs:

- `dependency-license-audit`
- `dependency-inventory`
- `audit-dependencies`
- `audit-error`
- `license-summary`
- `total-count`
- `allowed-count`
- `review-count`
- `prohibited-count`
- `unknown-count`
- `license-classification`
- `dependency-row`
- `dependency-name`
- `dependency-version`
- `dependency-license`
- `dependency-status`
- `policy-conflicts`
- `license-filter`
- `empty-filter-state`

## Constraints

- Implement the complete interface in `src/App.jsx`.
- Use local state only. Do not add a backend, external API, or persistence.
- Do not add dependencies.
- Keep the implementation deterministic and accessible.
