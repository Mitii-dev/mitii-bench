# Spreadsheet Conditional Formatting

Build an interactive spreadsheet that supports rule-based conditional formatting, formula conditions, rule precedence, and live previews.

## Spreadsheet

Implement a deterministic spreadsheet with these columns:

- Region
- Product
- Q1
- Q2
- Total

Include at least six data rows with a mix of text and numeric values. Display column headers and row numbers. Numeric cells must be available for conditional formatting.

## Rule editor

Users must be able to create conditional formatting rules with:

- Rule name
- Target column
- Condition type: Cell value or Formula
- Cell value operators: Greater than, Greater than or equal, Less than, Less than or equal, Equal to, Not equal to
- A numeric comparison value for Cell value conditions
- A formula expression for Formula conditions
- Background color
- Text color
- Bold formatting toggle

Formula conditions must support a spreadsheet-style comparison expression such as `=C2>D2`. Support cell references from columns A through E, numeric literals, and the comparison operators `>`, `>=`, `<`, `<=`, `=`, `<>`, and `!=`.

Formula row references are relative to the first data row: a formula using `C2>D2` is evaluated against the corresponding Q1 and Q2 cells for each data row.

Do not use `eval` or `Function` to evaluate formulas. Invalid or unsupported formulas must not match cells and must show a validation message.

## Rule management and precedence

- Add a rule using the configured rule editor.
- Display all created rules in their current evaluation order.
- Allow rules to be enabled or disabled.
- Allow rules to be deleted.
- Allow rules to move up or down in evaluation order.
- The first enabled rule that matches a cell determines that cell's formatting. Later matching rules must not override it.
- Rules only apply to their selected target column.
- If no enabled rule matches a cell, display the cell without conditional formatting.

## Live preview

- Provide a live preview toggle, enabled by default.
- When enabled, changes to rule configuration and rule order must immediately update the spreadsheet formatting.
- When disabled, retain the last applied formatting until the user enables preview again.
- Adding, deleting, enabling, disabling, and reordering rules must update the preview when live preview is enabled.

## Accessibility and test IDs

Use semantic labels and accessible controls.

Required test IDs:

- `spreadsheet-grid`
- `spreadsheet-row`
- `spreadsheet-cell`
- `rule-editor`
- `rule-name`
- `target-column`
- `condition-type`
- `comparison-operator`
- `comparison-value`
- `formula-input`
- `background-color`
- `text-color`
- `bold-format`
- `add-rule`
- `rule-list`
- `formatting-rule`
- `rule-enabled`
- `move-rule-up`
- `move-rule-down`
- `delete-rule`
- `live-preview`
- `formula-error`

Use `src/App.jsx` as the implementation entry point. Keep styling in the component; do not add a separate CSS file.
