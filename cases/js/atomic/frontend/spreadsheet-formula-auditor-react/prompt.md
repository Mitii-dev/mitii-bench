# Spreadsheet Formula Auditor

Build a React spreadsheet formula auditor that lets users edit cell contents, inspect formulas, detect broken references and circular dependencies, and understand calculation errors.

Implement the application in `src/App.jsx`. Do not use external spreadsheet or formula-evaluation libraries.

## Workbook

Create a fixed 6-column by 6-row workbook with columns A–F and rows 1–6.

- Each cell must be editable.
- Cells may contain numeric values, formulas, or be empty.
- Empty cells evaluate to zero.
- Numeric values must be finite numbers.
- A cell beginning with `=` is treated as a formula.
- Any other non-empty, non-numeric cell value produces a `#VALUE!` error.
- Include a useful initial workbook with working formulas and at least one formula dependency.

## Formula language

Support:

- Numeric literals, including decimals.
- Cell references such as `A1` and `F6`.
- Addition, subtraction, multiplication, and division.
- Parentheses for grouping.
- `SUM(range)` for rectangular ranges, such as `SUM(A1:B3)`.

Use standard operator precedence: parentheses, multiplication/division, then addition/subtraction.

Formula references are case-insensitive. Whitespace between tokens must be accepted.

A reference outside the workbook, such as `G1` or `A7`, is a broken reference and must produce `#REF!`.

Malformed formulas and unsupported functions must produce `#PARSE!`.

## Dependency analysis

- Identify direct cell references in each formula.
- Display the dependencies of the currently selected cell.
- Recalculate dependent cells when source cells change.
- Detect circular dependencies, including indirect cycles involving three or more cells.
- Every cell participating in a circular dependency must be identified as `#CYCLE!`.
- A formula depending on a cell with an error must produce `#DEPENDENCY!`.
- Do not mistake a normal dependency chain for a circular dependency.

## Calculation errors

Support and explain these error codes:

- `#REF!`: a reference points outside the workbook.
- `#CYCLE!`: the formula is part of a circular dependency.
- `#DIV/0!`: a division operation uses zero as its divisor.
- `#PARSE!`: the formula cannot be parsed or uses an unsupported expression.
- `#VALUE!`: a cell contains a non-numeric literal.
- `#DEPENDENCY!`: a formula depends on another cell that has an error.

Display the error code in the affected cell and provide a readable explanation in the audit panel. For dependency errors, identify the referenced cell that caused the failure.

## User interface

Include:

1. A spreadsheet grid with editable cells.
2. A selected-cell indicator.
3. A formula bar showing the selected cell's raw content.
4. A formula auditor panel.
5. A dependency list for the selected cell.
6. An error report listing affected cells, error codes, and explanations.
7. An audit summary showing the number of formulas, valid formulas, and cells with errors.

The grid must update calculations and audit results immediately when a cell changes.

Selecting a cell must update its formula bar and dependency list.

## Required test IDs

Use these exact IDs:

- `spreadsheet-grid`
- `formula-bar`
- `selected-cell`
- `formula-auditor`
- `audit-summary`
- `dependency-list`
- `error-report`
- `cell-error`

Each editable cell must also have a stable test ID in the format `cell-A1`, `cell-B2`, etc.

## Acceptance criteria

- A valid arithmetic formula calculates the expected result.
- A `SUM` range calculates the sum of all cells in the range.
- Editing a source cell recalculates dependent formulas.
- Invalid references are detected and explained.
- Direct and indirect circular dependencies are detected.
- Division by zero is detected and explained.
- Malformed formulas and unsupported functions are reported.
- Errors propagate to dependent formulas.
- Selecting a cell displays its direct dependencies.
- The application must not crash when a formula is invalid.

Keep the implementation deterministic and use only the supplied React starter.
