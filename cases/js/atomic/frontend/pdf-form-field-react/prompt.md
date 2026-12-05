# PDF Form Field Designer

Build a PDF Form Field Designer in React using `pdfjs-dist` for PDF page rendering and `pdf-lib` for PDF form-field creation and export.

## Requirements

Implement the feature in `src/App.jsx`.

### PDF upload

- Provide a PDF file input with `data-testid="pdf-file-input"`.
- Accept PDF files only.
- Reject non-PDF files with the message:
  `Please select a valid PDF file.`
- Load the uploaded PDF and display its pages.
- Show loading and error states.
- Handle invalid or unreadable PDF documents without crashing.

### Page workspace

- Render the uploaded PDF pages in a scrollable workspace.
- Each page must provide an interactive placement area.
- Preserve each page's dimensions and aspect ratio.
- Support placing fields independently on different pages.

### Field placement

Provide three field tools:

1. Text field
2. Checkbox field
3. Signature field

Use these test IDs:

- `field-tool-text`
- `field-tool-checkbox`
- `field-tool-signature`

When a tool is selected, clicking a PDF page must place the selected field at the clicked position.

Each placed field must:

- Belong to the page where it was placed.
- Have a unique field identifier.
- Retain its position and dimensions.
- Be selectable and removable.
- Be displayed as an overlay on its PDF page.

Use `data-testid="pdf-field"` for placed fields.

### Field behavior

- Text fields must become actual interactive PDF text fields during export.
- Checkbox fields must become actual interactive PDF checkbox fields during export.
- Signature fields must be represented by a visible signature placeholder in the exported PDF. Do not claim that this placeholder is a cryptographic digital signature.
- Removing a field must remove it from the workspace and exported PDF.
- Fields on different pages must remain associated with their original pages.

### Export

- Provide an export button with `data-testid="export-pdf"`.
- Generate a new PDF without modifying the original uploaded document.
- Preserve the original page order and page content.
- Add text and checkbox fields to their corresponding pages.
- Draw signature placeholders at their configured positions.
- Preserve field positions relative to page dimensions.
- Export the generated PDF as a downloadable file.
- Use `data-testid="export-download"` for the download link.
- Use the filename `<original-name>-filled.pdf`.

### State and error handling

- Display the total placed-field count using `data-testid="field-count"`.
- Display errors using `data-testid="pdf-error"`.
- Display loading state using `data-testid="pdf-loading"`.
- Disable export when no PDF is loaded or while exporting.
- Revoke generated object URLs when replaced or when the component unmounts.
- Do not allow invalid field placements outside the page boundaries.

## Acceptance criteria

- A valid PDF can be uploaded and its pages rendered.
- Invalid files are rejected.
- Text, checkbox, and signature fields can be placed on PDF pages.
- Fields can be removed.
- Field positions remain associated with their respective pages.
- Export creates a downloadable PDF containing the configured fields.
- The original uploaded PDF remains unchanged.

## Implementation

Implement the complete feature in `src/App.jsx`.
Keep styling inside the React component. Do not create a separate CSS file.
