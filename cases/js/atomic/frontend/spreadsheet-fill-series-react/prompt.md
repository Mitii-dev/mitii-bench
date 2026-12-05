# Spreadsheet Fill Series Engine

Build an interactive spreadsheet that fills selected cells with numeric, date, and custom sequences. The application must detect patterns from existing seed values.

## Spreadsheet

- Render an editable grid with at least 8 rows and 4 columns.
- Display column letters and row numbers.
- Initialize sample values that demonstrate numeric, date, and weekday sequences.
- Each cell must be editable.
- Clicking a cell sets the selection start. Shift-clicking another cell in the same row or column selects the range between them.
- Display the selected range and prevent filling when the selection is invalid.

## Fill series controls

Provide controls for:

- Series type: Auto detect, Numeric, Date, or Custom.
- Numeric step value.
- Date unit: Day, Week, Month, or Year.
- Custom sequence: comma-separated values.
- Fill Series action.

## Sequence behavior

### Auto detect

- Detect a numeric linear sequence from the first two selected cells and continue its difference.
- Detect a date sequence from the first two selected date cells and continue its interval in days.
- Recognize ordered weekday and month names and continue their sequence.
- When a text pattern cannot be recognized, repeat the selected seed values in order.

### Numeric

- Use the first selected cell as the starting value.
- If a second seed cell contains a valid number, infer the step from the difference between the first two values.
- If only one valid numeric seed exists, use the configured numeric step.
- Generate subsequent numeric values using the inferred or configured step.

### Date

- Use the first selected cell as the starting date.
- If a second seed cell contains a valid date, infer the interval in days.
- Otherwise use the configured date unit.
- Support day, week, month, and year increments.
- Preserve valid calendar dates when incrementing months or years.

### Custom

- Parse the custom sequence as comma-separated values.
- Reject an empty sequence.
- Fill target cells by repeating the supplied sequence in order.

## Selection and fill rules

- Fill only cells after the first two seed cells in the selected range.
- When a range contains only one seed cell, use the configured numeric step or date unit where applicable.
- Do not modify cells outside the selected range.
- Preserve seed cell values.
- A fill operation must update the spreadsheet immediately.
- Show a useful validation message for invalid ranges, invalid seed values, or invalid custom sequences.
- Filling must not create duplicate or extra rows or columns.

## Required test IDs

- `spreadsheet-grid`
- `spreadsheet-cell`
- `selection-range`
- `series-type`
- `numeric-step`
- `date-unit`
- `custom-sequence`
- `fill-series`
- `fill-error`

Use accessible labels for all controls. Implement the application in `src/App.jsx` and keep styling in the component.
