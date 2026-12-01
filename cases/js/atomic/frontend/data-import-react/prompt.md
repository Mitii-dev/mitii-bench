# Data Import

Build a complete data import management interface in React that allows users to upload CSV files, map columns, preview records, validate data, debug transformations, detect duplicates, execute dry runs, commit imports, rollback committed imports, and review import reports.

## Requirements

### 1. File Upload

- Support CSV file uploads through a file picker and drag-and-drop.
- Display the selected filename, file size, and detected row and column counts.
- Parse CSV headers and records.
- Handle empty files, malformed CSV files, missing headers, and unsupported file types.
- Allow users to replace or remove the selected file.

### 2. Column Mapping

- Display source columns detected from the uploaded file.
- Allow users to map source columns to target fields.
- Support automatic mapping when source headers match target field names.
- Allow manual mapping and changing existing mappings.
- Prevent multiple source columns from mapping to the same target field.
- Support unmapped columns without silently assigning them to incorrect fields.
- Target fields: `name`, `email`, `phone`, and `age`.

### 3. Data Preview

- Display a tabular preview of transformed records.
- Include source values, mapped values, and row status.
- Support navigating through preview records.
- Clearly distinguish valid, invalid, and duplicate records.
- Update the preview whenever mappings or transformations change.

### 4. Row-Level Validation

- Require `name` and `email`.
- Validate email addresses.
- Validate age as a non-negative integer when provided.
- Report validation errors against individual rows and fields.
- Allow users to identify and correct errors through mapping or transformation changes.
- Do not silently discard invalid records.

### 5. Transformation Debugging

- Support these transformations for mapped fields:
  - None
  - Trim whitespace
  - Convert to lowercase
  - Convert to number
- Allow transformations to be configured independently for each mapping.
- Show the original value, transformed value, and transformation result.
- Display transformation errors and affected row numbers.
- Recalculate validation whenever transformations change.

### 6. Duplicate Detection

- Detect duplicates using normalized email addresses.
- Normalize email values by trimming whitespace and converting them to lowercase.
- Identify duplicate records within the uploaded file.
- Identify records that already exist in the imported dataset.
- Display duplicate records separately from other validation failures.
- Prevent duplicate records from being committed.

### 7. Dry Run

- Provide a dry-run action that evaluates the current import without modifying the imported dataset.
- Calculate total rows, valid rows, invalid rows, duplicate rows, and eligible rows.
- Display a dry-run summary.
- Recalculate the dry run whenever mappings or transformations change.
- Prevent committing when no eligible records exist.

### 8. Commit

- Allow users to commit eligible records after a successful dry run.
- Commit only valid, nonduplicate records.
- Prevent repeated commits of the same import.
- Display the number of successfully imported records.
- Create an import history entry containing the import identifier, filename, timestamp, and record counts.

### 9. Rollback

- Allow users to rollback the most recently committed import.
- Restore the imported dataset to its state before that import.
- Prevent rollback of imports that have already been rolled back.
- Update the corresponding import history entry.
- Do not allow rollback of uncommitted imports.

### 10. Import Reports

- Display import history with filename, import ID, date, status, total rows, imported rows, invalid rows, and duplicate rows.
- Provide detailed reports for individual imports.
- Support downloading an import report as a CSV file.
- Reflect commit and rollback operations in the report.

## Interface

Organize the workflow into clearly identifiable sections:

1. File Upload
2. Column Mapping
3. Data Preview and Validation
4. Transformation Debugging
5. Duplicate Detection
6. Dry Run and Commit
7. Import History and Reports

Use the following required test IDs:

- `data-import`
- `file-upload`
- `column-mapping`
- `import-preview`
- `transformation-debugger`
- `duplicate-detection`
- `dry-run`
- `commit-import`
- `rollback-import`
- `import-report`
- `import-history`

Use accessible form labels, buttons, tables, and status messages.

## Behavior

- All import operations must work locally without a backend.
- Dry runs must never modify imported records.
- Only eligible records can be committed.
- A successful commit must be reversible through rollback.
- Updating a mapping or transformation must invalidate the previous dry-run result.
- Import history must remain consistent with commit and rollback operations.
- Handle empty states, invalid files, validation errors, and repeated actions.

## Implementation Constraints

- Use React with JavaScript.
- Implement the entire application in `src/App.jsx`.
- Do not create separate CSS files.
- Do not require external APIs, authentication, or backend services.
- Maintain consistent state across upload, mapping, validation, dry run, commit, rollback, and reporting.
