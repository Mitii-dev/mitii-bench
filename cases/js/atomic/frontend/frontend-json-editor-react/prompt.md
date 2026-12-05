# JSON Editor

Build a JSON editing studio in `src/App.jsx` using the provided React starter.

The application must support editing JSON through both a text editor and a structured tree view. Both views must represent the same document and remain synchronized.

## 1. Editor workspace

- Provide a JSON text editor with `data-testid="json-editor"`.
- Provide a structured tree view with `data-testid="tree-view"`.
- Provide controls to switch between Text and Tree views.
- Preserve the current document when switching views.
- Display a readable empty state when the document is empty.
- Invalid JSON must remain editable in Text view without crashing the application.

## 2. Tree editing

- Render nested objects and arrays recursively.
- Display object property names, array indexes, and primitive values.
- Allow editing string, number, and boolean values.
- Changes made in Tree view must update the JSON document and Text view.
- Tree editing must preserve the existing JSON value types.

## 3. Formatting and validation

- Provide a Format action that pretty-prints valid JSON with two-space indentation.
- Provide a validation status for valid and invalid JSON.
- Show JSON parsing errors with a useful line and column location.
- Do not replace invalid user input with an empty document.
- Provide a JSON Schema editor with `data-testid="schema-editor"`.
- Validate the document against the supplied schema.
- Support the following JSON Schema keywords:
  - `type`
  - `required`
  - `properties`
  - `items`
  - `enum`
  - `minimum`
  - `maximum`
  - `minLength`
  - `maxLength`
- Display schema validation errors with the affected JSON path.

## 4. Search

- Provide a search input with `data-testid="search-input"`.
- Search recursively through object keys and primitive values.
- Display matching JSON paths and values.
- Update results when the query changes.
- Display a useful empty state when there are no matches.

## 5. Undo and redo

- Provide Undo and Redo controls.
- Undo must restore the previous document.
- Redo must restore the document that was undone.
- Disable Undo or Redo when the corresponding history is empty.
- Keep history consistent when switching between Text and Tree views.

## 6. Import and export

- Provide an Import JSON control that accepts `.json` files.
- Import valid JSON into the editor.
- Reject invalid JSON and display its parsing error without replacing the current document.
- Provide an Export JSON action that downloads the current valid document as `document.json`.
- Do not export invalid JSON.

## 7. Required test IDs

Use these exact IDs:

- `json-editor`
- `tree-view`
- `text-view-button`
- `tree-view-button`
- `format-button`
- `validation-status`
- `error-location`
- `schema-editor`
- `schema-errors`
- `search-input`
- `search-results`
- `undo-button`
- `redo-button`
- `import-input`
- `import-error`
- `export-button`

## 8. Implementation constraints

- Implement the application in `src/App.jsx`.
- Keep styling in the component; do not create a separate CSS file.
- Use accessible labels and semantic controls.
- The application must handle nested objects, arrays, strings, numbers, booleans, and null values.
- Avoid external editor libraries. Use the React starter and browser APIs.
- Ensure invalid input, malformed schemas, and failed imports do not crash the application.
