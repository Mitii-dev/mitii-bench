# Spreadsheet Export Pipeline

Build a React spreadsheet exporter that filters tabular data and exports the
filtered result to CSV or XLSX. The exporter must preserve data types in XLSX,
apply selected formatting, and remain responsive when exporting large datasets.

Implement the feature in `src/App.jsx`.

## Requirements

1. Display a dataset with columns:
   - ID (string)
   - Name (string)
   - Category (string)
   - Amount (number)
   - Quantity (integer)
   - Active (boolean)
   - Created At (date)

2. Provide:
   - A text search that filters by name or ID.
   - A category filter with an "All categories" option.
   - A currency-format selector with USD and EUR options.
   - A date-format selector with ISO and localized display options.

3. The table and export actions must use the same filtered dataset.
   Show the total number of matching rows.

4. CSV export:
   - Export only filtered rows.
   - Include the column headers.
   - Apply the selected currency and date display formats.
   - Escape commas, quotes, and line breaks according to CSV rules.
   - Represent booleans as `true` or `false`.
   - Represent empty values as empty fields.
   - Use UTF-8 output.

5. XLSX export:
   - Export only filtered rows.
   - Include column headers.
   - Preserve strings, numeric values, booleans, dates, and empty cells as
     their corresponding spreadsheet types.
   - Apply the selected currency format to Amount cells.
   - Apply the selected date format to Created At cells.
   - Do not convert numeric or boolean values into formatted strings.

6. Large dataset handling:
   - Provide at least 5,000 deterministic records.
   - Do not render every record in the table at once; render a reasonable
     preview while keeping the full filtered dataset available for export.
   - Process export preparation in chunks and yield to the event loop
     between chunks so the interface can remain responsive.
   - Do not silently truncate exported records.

7. Export behavior:
   - Provide separate CSV and XLSX export buttons.
   - Download files with `.csv` and `.xlsx` extensions respectively.
   - Use a descriptive filename.
   - Show the number of rows exported and a status message after export.
   - Do not start an export when no rows match the filters.

## Interface contract

Use these exact test IDs:

- `spreadsheet-exporter`
- `search-input`
- `category-filter`
- `currency-format`
- `date-format`
- `filtered-row-count`
- `spreadsheet-preview`
- `csv-export`
- `xlsx-export`
- `export-status`

The preview may show only the first 50 matching rows, but the export must
contain every matching row.

## Data contract

Use deterministic sample data so the same record values are available on
every render. Include multiple categories, positive and negative amounts,
integer quantities, both boolean values, and valid dates.

Keep the implementation in `src/App.jsx`. Use the declared `xlsx` package
for XLSX generation.
