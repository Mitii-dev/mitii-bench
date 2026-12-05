# RBAC Policy Simulator

Build an interactive Role-Based Access Control (RBAC) Policy Simulator in `src/App.jsx`.

The simulator must let users evaluate whether a selected user can perform
an action on a resource based on their assigned roles and the configured
permissions.

## Core requirements

1. Display a list of users, their assigned roles, available resources,
   and supported actions.
2. Allow the user to select a user, resource, and action.
3. Provide an Evaluate button that evaluates the selected combination.
4. Display a clear ALLOW or DENY decision.
5. Explain the decision with the applicable role and permission rule.
6. Support users with multiple assigned roles.
7. Apply explicit deny precedence: if any assigned role explicitly denies
   the requested action on the resource, the final decision must be DENY.
8. If no assigned role grants the requested permission, deny by default.
9. Allow users to change role assignments and evaluate again.
10. Update the result when the user explicitly evaluates a new combination.

## Decision rules

- An explicit DENY from any assigned role overrides all ALLOW rules.
- Otherwise, an applicable ALLOW from at least one assigned role grants access.
- If no applicable ALLOW or DENY exists, the result is DENY by default.
- A role without a matching resource/action rule does not grant access.

## Required UI

- Main container: `data-testid="rbac-simulator"`
- User selector: `data-testid="user-select"`
- Resource selector: `data-testid="resource-select"`
- Action selector: `data-testid="action-select"`
- Evaluate button: `data-testid="evaluate-button"`
- Decision result: `data-testid="decision-result"`
- Explanation: `data-testid="decision-explanation"`
- Role assignment controls: `data-testid="role-assignment"`
- Role entries must expose their role name and an interactive assignment control.

The decision result must expose the final decision as visible text:
`ALLOW` or `DENY`.

The explanation must identify why the decision was made, including the
matching role and rule when applicable, or explain default denial.

Use accessible labels for all form controls. Keep the implementation
self-contained in `src/App.jsx`; do not add CSS files or external
dependencies.
