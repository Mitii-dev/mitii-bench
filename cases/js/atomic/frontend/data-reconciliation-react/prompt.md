# Data Reconciliation

Build a data reconciliation workspace in `src/App.jsx` that compares records from two external systems, identifies exact and partial matches, exposes field-level differences and record provenance, supports conflict resolution, and generates an audit report.

## Requirements

1. Display records from two systems and identify exact matches, partial matches, and unmatched records.
2. Use deterministic matching rules:
   - Exact match: normalized email addresses are equal.
   - Partial match: normalized full names and phone numbers are equal, but email addresses differ.
   - Unmatched: neither rule identifies a counterpart.
3. Show a reconciliation overview with total records, exact matches, partial matches, unmatched records, and resolved records.
4. Allow users to filter the reconciliation list by match type and resolution status.
5. Allow users to select a reconciliation entry and inspect both source records side by side.
6. Show field-level comparisons for name, email, phone, amount, and status. Clearly distinguish equal and differing values.
7. Show provenance for each source record, including source system, source record ID, and import filename.
8. Allow users to resolve each compared field by choosing System A, System B, or a manually entered value.
9. Applying a resolution must update the reconciliation entry, mark it resolved, and append an audit entry containing the record pair, changed fields, selected values, and timestamp.
10. Allow users to generate an audit report containing reconciliation totals and the resolution history.

## Behavior

- Start with the sample records supplied by the implementation.
- Selecting a reconciliation entry updates the comparison panel.
- Exact, partial, and unmatched entries must remain distinguishable.
- Unmatched entries must show that no counterpart exists; do not present fabricated field comparisons.
- Resolution controls must be available for entries with two source records.
- Manual values must be used only when the manual option is selected.
- Applying a resolution must not silently discard the source values or provenance.
- Generating a report must reflect the current reconciliation and audit state.
- Display a clear empty state when a filter has no matching entries.
- Do not create duplicate audit entries when no resolution is applied.

## Interface

Use these required test IDs:

- `reconciliation-workspace`
- `reconciliation-summary`
- `total-records`
- `exact-match-count`
- `partial-match-count`
- `unmatched-count`
- `resolved-count`
- `match-filter`
- `reconciliation-list`
- `reconciliation-item`
- `comparison-panel`
- `field-comparison`
- `provenance-system-a`
- `provenance-system-b`
- `resolution-control`
- `manual-value`
- `apply-resolution`
- `audit-history`
- `generate-report`
- `audit-report`

Use accessible labels for all inputs and buttons. Provide visible status text for match type, resolution state, and report generation.

Implement the application in `src/App.jsx` using the existing React starter. Do not add external dependencies or separate CSS files.
