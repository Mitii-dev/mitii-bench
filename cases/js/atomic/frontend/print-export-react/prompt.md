# Print and Export

Build a reporting interface in `src/App.jsx` that supports print-specific
layouts and downloadable report exports.

## Report interface

- Display a report containing multiple sections and tabular records.
- Each section must have a heading and its own records.
- Include a print action that calls the browser's print functionality.
- Provide a control to enable or disable starting each report section on a
  new printed page.
- In print mode, hide interactive controls and use a readable report layout.
- Prevent individual report records from splitting across printed pages.
- Apply page-break behavior only when printing; the normal screen layout
  must remain usable.

## Export formats

- Provide CSV and JSON as supported export formats.
- Provide XLSX as an unsupported format option.
- Generate a downloadable file for supported formats.
- Use appropriate file extensions and MIME types.
- CSV output must include a header row and correctly escape commas,
  quotation marks, and line breaks.
- JSON output must contain a report title, export timestamp, and all
  report sections and records.
- Selecting XLSX and attempting to export must show an explanatory error.
  It must not start an export or download a file.

## Export progress and cancellation

- Show export progress as a percentage while an export is running.
- Provide a cancel action while an export is running.
- Cancellation must stop the export before a download is created.
- Show a cancelled status after cancellation.
- On successful completion, trigger the file download and show a success
  status.
- Prevent multiple simultaneous exports.
- Reset progress when a new export starts.

## Required test IDs

Use these exact `data-testid` values:

- `print-export-manager`
- `report-content`
- `report-section`
- `print-button`
- `page-break-toggle`
- `export-format`
- `export-button`
- `export-progress`
- `cancel-export`
- `export-status`
- `export-error`

## Implementation constraints

- Implement the interface in `src/App.jsx`.
- Export `App` using the starter's expected named and default exports.
- Use React and browser APIs; do not add external dependencies.
- Keep component styling inline. Print-specific CSS may be included in a
  style element rendered by the component.
- Do not create separate CSS files.
