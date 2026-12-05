# ABAC Policy Playground

Build an interactive Attribute-Based Access Control (ABAC) playground that evaluates access requests using subject, resource, action, and environment attributes.

## Requirements

1. Provide editable attributes for all four categories:
   - Subject: user ID, role, department, and clearance.
   - Resource: resource ID, owner ID, department, and classification.
   - Action: read, update, or delete.
   - Environment: network, MFA verification, and access time.
2. Provide an Evaluate button that evaluates the current attribute values.
3. Display an Allow or Deny decision.
4. Display the matched policy rule and a human-readable explanation.
5. Re-evaluate when the user changes attributes and clicks Evaluate again.
6. Provide a Reset button that restores the initial attributes and clears the previous result.

## Policy behavior

Apply the following rules in order:

1. Deny when the resource classification exceeds the subject's clearance.
2. Deny update and delete actions when MFA is not verified.
3. Deny update and delete actions when the network is not corporate.
4. Deny update and delete actions outside business hours.
5. Allow administrators when no preceding deny rule applies.
6. Allow resource owners to read or update their own resources.
7. Allow users to read resources belonging to their department when their clearance is sufficient.
8. Deny all requests that do not match an allow rule.

Explicit deny rules must take precedence over allow rules. The first matching rule determines the decision.

## Interface

- Group the controls into Subject, Resource, Action, and Environment sections.
- Use accessible labels for all inputs.
- Add `data-testid="abac-playground"` to the main playground.
- Add `data-testid="evaluate-button"` to the Evaluate button.
- Add `data-testid="reset-button"` to the Reset button.
- Add `data-testid="evaluation-result"` to the decision result.
- Add `data-testid="decision-explanation"` to the explanation.
- Add `data-testid="matched-rule"` to the matched rule.

## Implementation

Implement the application in `src/App.jsx` using the `react-js` starter.

Export the React component as a named `App` export and export a pure `evaluatePolicy` function that accepts an object containing `subject`, `resource`, `action`, and `environment`.

The policy evaluation function must return an object containing:

- `decision`: `"allow"` or `"deny"`.
- `matchedRule`: the identifier of the first matching rule.
- `explanation`: a human-readable explanation of the decision.
