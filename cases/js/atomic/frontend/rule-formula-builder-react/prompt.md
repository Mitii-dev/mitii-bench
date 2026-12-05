Build a business Rule and Formula Builder in `src/App.jsx` using the React starter.

## Rule builder

- Allow users to create, edit, and remove conditions.
- Support nested condition groups.
- Each group must support AND and OR logical operators.
- Conditions must support typed fields and compatible operators.
- Include number, string, and boolean sample fields.
- Support adding nested groups and conditions inside groups.
- Prevent removing the root group.
- Validate empty groups, missing fields, missing values, and invalid operators.

## Typed operators

Support these field types and operators:

- Number: equals, not-equals, greater-than, less-than, greater-than-or-equal, less-than-or-equal.
- String: equals, not-equals, contains.
- Boolean: equals, not-equals.

Do not allow operators that are incompatible with a field's type.

## Formula builder

- Provide an editable formula input.
- Support numeric literals, field references, parentheses, unary signs, addition, subtraction, multiplication, and division.
- Respect standard arithmetic precedence.
- Parse and evaluate formulas without using `eval` or `Function`.
- Report malformed expressions, unknown fields, and division by zero.
- Display the evaluated formula result using sample data.

## Validation and preview

- Validate the rule tree and formula before previewing.
- Evaluate nested groups recursively using their AND/OR operators.
- Preview the rule against editable sample data.
- Display whether the rule matched and the calculated formula result.
- Show actionable validation errors and do not preview invalid configurations.

## Configuration import/export

- Export the current rule, formula, and configuration name as JSON.
- Import a valid JSON configuration and update the editor.
- Reject malformed or incompatible configurations without corrupting the current editor state.
- Show useful import errors.

## Required test IDs

- `rule-formula-builder`
- `rule-name`
- `condition-tree`
- `root-operator`
- `add-condition`
- `add-group`
- `condition-group-{groupId}`
- `condition-field-{conditionId}`
- `condition-operator-{conditionId}`
- `condition-value-{conditionId}`
- `remove-condition-{conditionId}`
- `formula-input`
- `formula-error`
- `validate-rule`
- `validation-errors`
- `sample-amount`
- `sample-customer-type`
- `sample-active`
- `preview-rule`
- `preview-result`
- `export-config`
- `export-json`
- `import-json`
- `import-config`
- `import-error`

Use accessible labels for controls. Keep the implementation in `src/App.jsx` and use inline styles rather than a separate CSS file.
