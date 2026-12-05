# Image Editor

Build a browser-based image editing workspace in `src/App.jsx` using React.

Use the browser Canvas API for image manipulation. Do not require a backend or external image-processing service.

## Required workspace

Provide:

- An image upload control accepting PNG, JPEG, and WebP files.
- An editing canvas displaying the uploaded image.
- A toolbar or controls for crop, rotate, resize, compression, annotations, comparison, zoom, and history.
- A visible editing status and image dimensions.
- An export action that downloads the edited image.

The root workspace must use `data-testid="image-editor"` and the canvas must use `data-testid="image-canvas"`.

## Image upload

- Use `data-testid="image-input"` for the file input.
- Accept PNG, JPEG, and WebP images.
- Reject unsupported files with a visible error.
- Display the selected image and its original dimensions.
- Replacing the image must reset the editing history and editing state.

## Crop

Provide numeric controls for crop X, crop Y, crop width, and crop height.

Use these test IDs:

- `crop-x`
- `crop-y`
- `crop-width`
- `crop-height`
- `apply-crop`

Crop coordinates are relative to the original image dimensions. Reject invalid or out-of-bounds crop regions without changing the image.

## Rotate

Provide `rotate-left` and `rotate-right` controls. Each action rotates the image by 90 degrees. Update the displayed dimensions after rotation.

## Resize

Provide `resize-width`, `resize-height`, and `apply-resize`.

Resizing must update the actual image pixels, preserve the requested dimensions, and reject zero, negative, non-numeric, or excessively large dimensions. Limit either output dimension to 4096 pixels.

## Compression

Provide a quality control with test ID `compression-quality`, accepting values from 0.1 to 1.

Provide an `apply-compression` action. Use the selected quality when exporting JPEG or WebP. Display the selected quality and resulting export format. PNG export must remain lossless and must not silently claim that JPEG quality affects PNG output.

## Annotations

Provide controls to add text annotations with:

- Text input: `annotation-text`
- X coordinate: `annotation-x`
- Y coordinate: `annotation-y`
- Add action: `add-annotation`

Render annotations onto the edited image and include them in the exported image. Empty annotation text must not be added.

## Before and after comparison

Provide `comparison-toggle` to switch between the original uploaded image and the current edited image. Switching comparison must not modify the editing state or history.

## Zoom and pan

Provide `zoom-in`, `zoom-out`, and `zoom-reset` controls.

- Zoom must be bounded between 0.25x and 4x.
- Display the current zoom using `zoom-level`.
- Provide `pan-left`, `pan-right`, `pan-up`, and `pan-down` controls.
- Panning must not modify image pixels or editing history.

## Undo and redo

Provide `undo-button` and `redo-button`.

- Every successful image modification must create a history entry.
- Undo restores the previous image state.
- Redo restores the next image state.
- Undo and redo must not create additional history entries.
- Disable the corresponding action when no history entry is available.
- Invalid operations must not modify history.

## Export

Provide:

- `export-format` with PNG, JPEG, and WebP choices.
- `export-button` to generate and download the edited image.
- `export-status` to display export progress, success, or failure.

Export must include all applied image modifications and annotations. Use the selected format and compression quality where supported. Do not export the original image when edits are present.

## Accessibility and implementation

- Use associated labels for inputs.
- Use semantic buttons and accessible status messages.
- Provide visible validation errors.
- Disable editing controls until an image is loaded.
- Clean up object URLs and asynchronous image resources when replacing images or unmounting.
- Keep styling in `src/App.jsx`; do not create a separate CSS file.
- Export both named and default `App` components.
