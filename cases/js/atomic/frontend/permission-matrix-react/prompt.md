# Permission Matrix Editor

Build a Workspace Access Control Console in React. Implement the interface in `src/App.jsx`.

## Objective

Create a resource/action permission matrix for workspace roles. The matrix must support multi-parent role inheritance, per-cell overrides, and deterministic resolution of conflicting inherited permissions.

## Roles and inheritance

Display these roles and their fixed parent relationships:

| Role    | Inherits from   |
| ------- | --------------- |
| Viewer  | None            |
| Editor  | Viewer          |
| Auditor | Viewer          |
| Manager | Editor, Auditor |
| Admin   | Manager         |

Inheritance is transitive. A role receives the effective permissions of its parent roles unless it defines its own permission for that resource/action.

## Resources and actions

The matrix must include these resources:

- Projects
- Reports
- Billing

Each resource must expose these actions:

- View
- Create
- Edit
- Delete
- Export

## Initial direct permissions

Use these initial direct permission assignments. Any permission not listed is inherited or defaults to denied.

**Viewer**

- Projects: View = Allow
- Reports: View = Allow
- Billing: View = Deny

**Editor**

- Projects: Create = Allow, Edit = Allow
- Reports: Edit = Allow, Export = Deny

**Auditor**

- Projects: Edit = Deny
- Reports: Export = Allow
- Billing: View = Allow, Export = Allow

**Manager**

- No direct overrides initially.

**Admin**

- Projects: Delete = Allow
- Reports: Delete = Allow
- Billing: Delete = Allow

## Permission resolution

Each role/resource/action combination has a local override with one of three values:

- `inherit`: remove the local override and resolve from parent roles.
- `allow`: explicitly grant the permission.
- `deny`: explicitly deny the permission.

Resolve effective permissions using these rules:

1. A local `allow` or `deny` override takes precedence over all inherited values.
2. If a role has one parent, use that parent's effective permission when no local override exists.
3. If multiple parents provide the same effective permission, inherit that permission.
4. If multiple parents disagree, resolve the conflict as `deny`.
5. If no parent provides a grant, the effective permission is `deny`.

The UI must distinguish:

- Allowed permissions
- Denied permissions
- Inherited permissions
- Explicit local overrides
- Inherited conflicts

A conflict must be visible even though its effective result is denied. A local override must clear the inherited conflict indicator for that cell.

## Interactions

- Selecting a role displays its permission matrix.
- Every matrix cell has an override selector with `Inherit`, `Allow`, and `Deny`.
- Changing a selector updates the effective permission immediately.
- Selecting `Inherit` removes the local override; it does not store an explicit permission.
- A role's inherited permissions must reflect changes to its ancestors.
- Provide a control to reset all local overrides for the selected role.
- Do not allow editing the fixed role inheritance relationships.

## Required test IDs

- Role selector: `role-selector`
- Selected role's parent list: `role-parents`
- Permission matrix: `permission-matrix`
- Matrix cell: `permission-cell-{roleId}-{resourceId}-{actionId}`
- Cell override selector: `permission-override-{roleId}-{resourceId}-{actionId}`
- Effective permission label: `permission-effective-{roleId}-{resourceId}-{actionId}`
- Conflict indicator: `permission-conflict-{roleId}-{resourceId}-{actionId}`
- Reset selected role overrides: `reset-role-overrides`
- Live status message: `permission-status`

Use lowercase IDs:

- Roles: `viewer`, `editor`, `auditor`, `manager`, `admin`
- Resources: `projects`, `reports`, `billing`
- Actions: `view`, `create`, `edit`, `delete`, `export`

## Accessibility and implementation

- Use semantic table markup for the matrix.
- Every override selector must have an accessible label identifying its role, resource, and action.
- Use semantic buttons and form controls.
- Announce permission changes and reset results through an `aria-live` status region.
- Keep styling in `src/App.jsx`; do not create a separate CSS file.
- Do not use an external permissions or access-control library.
- Export the React component as a named `App` export.
