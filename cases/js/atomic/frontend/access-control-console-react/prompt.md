# Access Control Console

Build a role-based access-management console in React. Administrators must be able to manage role permissions, resource inheritance, user-role assignments, simulate policy decisions, and review changes before applying them.

## 1. Roles and permissions

Provide these roles:

- Admin
- Editor
- Viewer

Provide these permission actions:

- View
- Create
- Update
- Delete

Each role must have configurable permissions for each resource and action.

A permission rule must support three values:

- Allow
- Deny
- Inherit

Rules must be editable through the interface.

## 2. Resources and inheritance

Provide this resource hierarchy:

- Organization
  - Projects
    - Project Alpha
    - Project Beta
  - Billing
  - Reports

Requirements:

- Display the resource hierarchy.
- Allow rules to be configured at individual resource levels.
- An Inherit rule must use the nearest ancestor's explicit rule for the same role and action.
- If no ancestor contains an explicit rule, the result is Deny.
- An explicit child rule overrides an inherited parent rule.
- Changing a parent rule must affect descendants that inherit that permission.
- Display whether a permission is explicitly configured or inherited.

## 3. Access matrix

Display a permission matrix for the selected role.

- Rows represent resources.
- Columns represent View, Create, Update, and Delete.
- Display the effective permission for every resource/action combination.
- Distinguish Allow, Deny, and inherited permissions.
- Changing the selected role must update the matrix.
- Changing a staged rule must not alter the applied matrix until the change is committed.

## 4. User assignment

Provide these demo users:

- Alice Johnson
- Ben Carter
- Cara Williams

Requirements:

- Display each user's assigned roles.
- Allow roles to be assigned to and removed from users.
- Stage assignment changes for review.
- Prevent duplicate role assignments.
- A user can have multiple roles.
- Effective access must be calculated across all assigned roles.
- If any assigned role explicitly denies an action, Deny takes precedence.
- Otherwise, if at least one assigned role allows the action, the result is Allow.
- If no role allows the action, the result is Deny.
- A user with no assigned roles has no access.

## 5. Policy simulation

Provide a policy simulator with:

- User selector
- Resource selector
- Action selector
- Simulate button

The simulator must:

- Evaluate the selected user's effective permission.
- Include all assigned roles.
- Apply resource inheritance.
- Apply Deny-overrides conflict resolution.
- Display Allow or Deny.
- Explain the decision, including the role and rule source where applicable.
- Update the result when the user runs another simulation.
- Never treat an unassigned role as granting access.

## 6. Change staging and review

Permission edits and user-role assignment changes must be staged before they take effect.

Requirements:

- Display all pending changes in a review section.
- Identify the change type, target, previous value, and proposed value.
- Applying changes must commit all pending changes.
- Applied changes must update the access matrix, user assignments, and policy simulation.
- Applying changes must clear the pending change list.
- Discarding changes must remove all pending changes without changing applied permissions or assignments.
- Multiple changes must be reviewable together.
- Repeatedly staging an edit to the same role/resource/action must update its pending value rather than create duplicate entries.

## 7. Audit log

Display an audit log of applied changes.

Each entry must include:

- Actor
- Action
- Target
- Previous value
- New value
- Timestamp

Requirements:

- Record permission changes and role assignment changes.
- Do not record discarded or unapplied changes.
- Display newest entries first.
- Applying multiple changes must create an audit entry for each applied change.
- The audit log must update immediately after changes are applied.

Use `Admin` as the demo actor.

## 8. Required data-testid values

Use these exact values:

- `access-control-console`
- `role-selector`
- `resource-selector`
- `permission-action`
- `permission-decision`
- `stage-permission`
- `access-matrix`
- `matrix-row`
- `user-list`
- `user-item`
- `user-role-selector`
- `stage-assignment`
- `policy-simulator`
- `simulation-user`
- `simulation-resource`
- `simulation-action`
- `simulate-policy`
- `simulation-result`
- `change-review`
- `pending-change`
- `apply-changes`
- `discard-changes`
- `audit-log`
- `audit-entry`

## 9. Demo data

Use the following initial roles, resources, and users:

| Type      | Values                                                                |
| --------- | --------------------------------------------------------------------- |
| Roles     | Admin, Editor, Viewer                                                 |
| Resources | Organization, Projects, Project Alpha, Project Beta, Billing, Reports |
| Users     | Alice Johnson, Ben Carter, Cara Williams                              |
| Actions   | View, Create, Update, Delete                                          |
| Decisions | Allow, Deny, Inherit                                                  |

Initial assignments:

- Alice Johnson: Admin
- Ben Carter: Editor
- Cara Williams: Viewer

Initial permission rules:

- Admin: Allow all actions on all resources.
- Editor:
  - Projects: Allow View, Create, and Update.
  - Reports: Allow View.
  - All other rules: Inherit.
- Viewer:
  - Projects: Allow View.
  - Reports: Allow View.
  - All other rules: Inherit.

The default decision when no explicit rule exists in the resource hierarchy is Deny.

## 10. Implementation

- Use the `react-js` starter.
- Implement the application in `src/App.jsx`.
- Keep styling in the main component; do not create a separate CSS file.
- Use accessible labels and semantic HTML.
- Keep the interface usable on desktop and mobile.
- Do not require a backend or external authentication service.
