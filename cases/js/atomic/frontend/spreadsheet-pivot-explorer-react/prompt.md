# Pivot Table Explorer

Build an interactive Pivot Table Explorer in React. Users must be able to group tabular records, aggregate numeric measures, filter source records, and pivot the results across configurable dimensions.

Implement the application in `src/App.jsx`.

## Dataset

Provide a built-in deterministic dataset containing at least 12 records with these fields:

- `region`
- `product`
- `quarter`
- `channel`
- `sales`
- `units`

Include multiple distinct values for each categorical field so that grouping, filtering, and pivoting produce meaningful results.

## Configuration

Provide these controls:

- Row dimension: choose `region`, `product`, `quarter`, or `channel`.
- Column dimension: choose `region`, `product`, `quarter`, `channel`, or `None`.
- Measure: choose `sales` or `units`.
- Aggregation: choose `sum`, `average`, `count`, `minimum`, or `maximum`.
- Filter field: choose `None`, `region`, `product`, `quarter`, or `channel`.
- Filter value: choose `All` or a value available for the selected filter field.

Changing any configuration must recalculate the pivot table immediately.

When the filter field changes, reset the filter value to `All`. When the filter field is `None`, the filter value control must be disabled and all source records must be included.

## Pivot behavior

- Group filtered records by the selected row dimension.
- When a column dimension is selected, create one pivot column for each distinct value of that dimension.
- When column dimension is `None`, show one result column named `Value`.
- Apply the selected aggregation to each row/column intersection.
- Support sum, arithmetic average, record count, minimum, and maximum.
- Display a total for each row and a grand total for each pivot column.
- The grand total must aggregate the complete filtered record set, not the displayed group totals.
- Empty intersections must display an em dash rather than zero.
- Numeric results must be readable and avoid unnecessary trailing decimal zeros.

## Summary

Display:

- Total source records.
- Records remaining after filtering.
- Number of distinct row groups.

All summary values must update when the configuration changes.

## Required test IDs

Use these exact `data-testid` values:

- `pivot-explorer`
- `row-dimension`
- `column-dimension`
- `measure`
- `aggregation`
- `filter-field`
- `filter-value`
- `source-row-count`
- `filtered-row-count`
- `group-count`
- `pivot-table`
- `pivot-row`
- `pivot-grand-total`

## Interaction and accessibility

- Give every configuration control an associated visible label.
- Use semantic table markup with table headers.
- Ensure all controls can be operated using a keyboard.
- Keep the interface usable when a filter produces no matching records.
- Do not mutate the source dataset when filtering or changing pivot configuration.

## Runtime constraints

Use React state and derived calculations. Keep the implementation and styling in `src/App.jsx`; do not add a separate CSS file.
