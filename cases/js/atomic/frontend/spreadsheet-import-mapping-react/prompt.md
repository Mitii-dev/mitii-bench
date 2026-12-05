# Spreadsheet Import Mapper

Build a spreadsheet import mapping interface in `src/App.jsx`.

The application must allow users to upload CSV and Excel `.xlsx` files,
map source columns to a fixed target schema, preview transformed records,
identify invalid rows, and import valid records.

## File Upload

- Support `.csv` and `.xlsx` files.
- For Excel workbooks, read the first worksheet.
- Treat the first row as column headers.
- Display the uploaded filename and detected source columns.
- Show a clear error for unsupported, empty, or unreadable files.
- Do not silently accept files with no usable headers or data rows.

Use the `xlsx` package for spreadsheet parsing.

## Target Schema

Map uploaded source columns to these target fields:

| Field         | Required | Validation                                  |
| ------------- | -------- | ------------------------------------------- |
| customer_id   | Yes      | Positive integer                            |
| full_name     | Yes      | Non-empty trimmed string                    |
| email         | Yes      | Valid email address; normalize to lowercase |
| signup_date   | No       | Valid date; normalize to YYYY-MM-DD         |
| monthly_spend | No       | Non-negative number                         |

## Column Mapping

- Render one mapping selector for every target field.
- Each selector must include all source headers and a `Not mapped` option.
- Automatically select an exact or obvious matching source header when possible.
- A source column cannot be mapped to multiple target fields.
- Changing a mapping must update the preview and validation results.
- Required target fields without mappings must be reported.

## Transformation Preview

- Display the mapped target values for each source row.
- Trim text values.
- Normalize email addresses to lowercase.
- Normalize valid dates to `YYYY-MM-DD`.
- Convert numeric values to numbers.
- Preserve the original source row number.
- Update the preview when mappings change.

## Validation and Invalid Rows

- Validate each row independently.
- Report every validation error for each invalid row.
- Include the source row number and readable error messages.
- Rows with missing required mappings must not be considered valid.
- Invalid optional values must also make their row invalid when supplied.
- Do not include invalid rows in the import.

## Import

- Show valid and invalid row counts.
- Allow importing only when at least one valid row exists.
- Import only valid transformed records.
- Display the number of successfully imported records.
- Changing a mapping or uploading another file must recalculate the preview.
- A new upload must reset the previous import result.

## Required Test IDs

- `spreadsheet-import-mapper`
- `file-input`
- `file-name`
- `source-columns`
- `mapping-panel`
- `mapping-select-customer_id`
- `mapping-select-full_name`
- `mapping-select-email`
- `mapping-select-signup_date`
- `mapping-select-monthly_spend`
- `preview-table`
- `valid-row-count`
- `invalid-row-count`
- `invalid-rows`
- `import-button`
- `import-summary`
- `upload-error`

## Runtime

Implement the application in `src/App.jsx`.

Use React and the declared `xlsx` package. Keep the interface usable on
desktop and mobile layouts. Do not create separate CSS files.
