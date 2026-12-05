# Worker-Based Image Processing

Build an image-processing application in `src/App.jsx` that performs image transformations in a Web Worker rather than blocking the main UI thread.

## Image input and preview

- Provide an image file input that accepts image files.
- Display the loaded image in a canvas.
- Provide a deterministic sample image so the application can be tested without uploading a file.
- Preserve the original image data so users can reset or process it again without cumulative quality loss.

## Processing operations

Support these operations:

### Resize

- Allow users to specify target width and height.
- Reject non-positive dimensions.
- Return image data with the requested dimensions.

### Crop

- Allow users to specify crop x, y, width, and height.
- Reject invalid or out-of-bounds crop regions.
- Return only the requested crop region.

### Filters

Support:

- Grayscale
- Sepia
- Invert
- Brightness

Brightness must accept a numeric adjustment from -100 to 100.

## Worker execution

- Perform resize, crop, and filter operations in a Web Worker.
- Use a worker message protocol with unique request IDs.
- Transfer pixel buffers where supported instead of unnecessarily copying large image data.
- Display a processing state while work is pending.
- Display the processed image when the matching worker response succeeds.
- Display a useful error message when processing fails.
- Ignore responses that do not match the active request.
- Terminate the worker when the component unmounts.
- Do not perform image transformation loops on the main thread.

## Reset behavior

- Restore the original image and dimensions.
- Clear processing errors and pending operation state.
- Prevent a late response from replacing the reset image.

## Required test IDs

- `image-upload`
- `sample-image`
- `image-canvas`
- `processing-status`
- `resize-width`
- `resize-height`
- `crop-x`
- `crop-y`
- `crop-width`
- `crop-height`
- `filter-select`
- `brightness`
- `process-image`
- `reset-image`
- `processing-error`
- `image-dimensions`

## Constraints

- Implement the React interface in `src/App.jsx`.
- Implement worker execution in `src/image.worker.js`.
- Put reusable pixel transformation logic in `src/imageProcessing.js`.
- Use the Vite-compatible module Worker constructor.
- Keep styling in the React component.
- Do not add external dependencies.
