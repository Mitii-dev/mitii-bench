# Spreadsheet Cell-Level Permissions

Build a React spreadsheet where cell editability is controlled by user roles, cell ranges, and conditions evaluated against the row's data.

Implement the application in `src/App.jsx`. Do not use external permission or spreadsheet libraries.

## Workbook

Create a workbook with these columns:

- A: ID
- B: Owner
- C: Status
- D: Budget
- E: Notes

Include at least five data rows. Use these status values in the initial data: Draft, In Review, and Approved.

Column headers are never editable. Data cells must be independently evaluated for permission.

## Roles and identity

Support these roles:

- `Admin`
- `Manager`
- `Contributor`
- `Viewer`

Provide a role selector and a current-user selector with at least two available users.

The default role must be Contributor.

## Permission rules

Implement the following rules:

1. Admin:
   - Allow editing in range B2:E6.
   - Deny editing in range A2:A6. IDs are immutable.

2. Manager:
   - Allow editing in range D2:D6 when the row's Status is not `Approved`.
   - Deny editing in range D2:D6 when the row's Status is `Approved`.

3. Contributor:
   - Allow editing in range E2:E6 only when the row's Owner matches the current user AND the row's Status is `Draft`.
   - Other cells remain read-only.

4. Viewer:
   - All data cells are read-only.

## Permission evaluation

- Evaluate permissions separately for each cell.
- A rule applies only when the selected role, cell range, and all specified row conditions match.
- Explicit deny rules take precedence over allow rules.
- Cells without a matching allow rule are read-only.
- Row conditions must use the current row's values.
- Changing a cell's value must immediately recalculate permissions for affected cells.
- Changing the role or current user must immediately recalculate permissions throughout the workbook.

## Editing behavior

- Editable cells must accept user input.
- Read-only cells must be disabled or otherwise prevent editing.
- Attempting to edit a read-only cell must not change its value.
- Editing an allowed cell must update the workbook state.
- Display a clear editable/read-only status for the selected cell.

## Permission explanation

For the selected cell, explain why it is editable or read-only.

Examples:

- "Allowed: Admin can edit this range."
- "Denied: IDs are immutable."
- "Denied: Approved rows are read-only for Managers."
- "Denied: This row belongs to another user."
- "Denied: This row is not in Draft status."
- "Denied: Viewer role cannot edit cells."

The explanation must reflect the actual matching rule or condition.

## Permission rules panel

Display the available rules and their effects, including:

- Role
- Allowed or denied effect
- Cell range
- Row condition, when applicable

## Required test IDs

Use these exact IDs:

- `permission-workbook`
- `role-selector`
- `current-user`
- `permission-rules`
- `permission-status`
- `selected-cell`
- `permission-explanation`

Each editable cell must have a stable test ID in the format `cell-A2`, `cell-D3`, etc.

## Acceptance criteria

- Admin can edit allowed cells but cannot edit IDs.
- Manager can edit non-Approved budgets but cannot edit Approved budgets.
- Contributor can edit Notes only on their own Draft rows.
- Changing the current user changes Contributor permissions.
- Viewer cannot edit any data cell.
- Editing a row's Status or Owner immediately updates applicable permissions.
- Explicit deny rules override allow rules.
- Permission explanations identify the reason for the decision.
- The application must not crash when switching roles or editing cells.

Keep the implementation deterministic and use only the supplied React starter.
