# PDF Page Reordering Workspace

Build a React workspace that allows users to modify the page structure of
an uploaded PDF and export the resulting document.

Use `pdf-lib` to perform actual PDF document operations. Updating only the
displayed page list is not sufficient.

## Requirements

### 1. Upload and inspect

- Accept one PDF file.
- Load the PDF and display its total page count.
- Display every page as an individual page card.
- Display the current page position and original page dimensions.
- Show a useful error if the file is invalid or cannot be loaded.
- Do not accept non-PDF files.

### 2. Reorder pages

- Allow moving each page one position up or down.
- Preserve all other page positions.
- Disable moving the first page up and the last page down.
- Update page numbering immediately after reordering.

### 3. Rotate pages

- Support clockwise and counterclockwise rotation.
- Each rotation action changes the page orientation by 90 degrees.
- Rotation must be independent for each page.
- Repeated rotations must be accumulated correctly.

### 4. Remove pages

- Allow removing individual pages.
- Never allow the document to become empty.
- Disable removal when only one page remains.

### 5. Duplicate pages

- Duplicate a page immediately after its current position.
- Preserve the duplicated page's source content and rotation.
- Allow duplicated pages to be reordered, rotated, or removed independently.

### 6. Export

- Export a new PDF using the current page order.
- Preserve original page content.
- Apply each page's current rotation.
- Include duplicated pages.
- Exclude removed pages.
- Generate a downloadable PDF file.
- Do not modify the original uploaded file.

### 7. State and error handling

- Disable editing and exporting while the original PDF is loading.
- Disable export when no PDF is loaded.
- Show an export-in-progress state.
- Display an error if PDF loading or exporting fails.
- Revoke previously generated object URLs when replacing an export or
  unmounting the component.

## Required data-testid values

- `pdf-workspace`
- `pdf-file-input`
- `pdf-page-list`
- `pdf-page`
- `page-position`
- `page-count`
- `page-rotate-left`
- `page-rotate-right`
- `page-move-up`
- `page-move-down`
- `page-duplicate`
- `page-remove`
- `export-pdf`
- `export-download`
- `pdf-error`
- `pdf-loading`

## Implementation

Implement the feature in `src/App.jsx` using the `react-js` starter.
Use `pdf-lib` for PDF document loading, page copying, rotation, and export.
Keep the original PDF unchanged.
