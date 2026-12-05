# Batch Image Transformation Queue

Build a React interface that lets users select multiple images, configure
shared transformation settings, and process the images through a queue.
Each image must have an independent result and error state, while the
interface displays aggregate processing progress.

## Requirements

1. Allow selecting multiple image files.
2. Display each selected image in a queue with its filename and status.
3. Provide shared transformation settings:
   - Maximum output width in pixels (optional).
   - Maximum output height in pixels (optional).
   - Rotation: 0°, 90°, 180°, or 270°.
   - Output format: PNG, JPEG, or WebP.
   - Output quality from 0.1 to 1.0, used for JPEG and WebP.
4. Preserve the image's aspect ratio when resizing. If both dimensions
   are provided, fit the image within those bounds without stretching.
5. Process images sequentially when the user starts the queue.
6. Show each item's status as Pending, Processing, Completed, or Failed.
7. If one image fails, mark only that item as Failed and continue with
   the remaining queue items.
8. Show aggregate progress as completed items divided by total items.
   Failed items count as completed processing attempts.
9. Provide a download link for each successfully transformed image.
10. Prevent starting another processing run while the queue is processing.
11. Reject unsupported files with a per-item error instead of stopping
    the entire queue.
12. Show a useful empty state when no images have been selected.

## Behavior

- Selecting files creates queue items in Pending state.
- Starting processing handles each item independently and sequentially.
- An item becomes Completed only after its transformed output is ready.
- An item becomes Failed when its file cannot be decoded or transformed.
- Processing continues after an item fails.
- Progress updates after every completed or failed attempt.
- Selecting a new batch replaces the existing queue.
- Do not start processing when the queue is empty.

## Interface

Use these exact `data-testid` values:

- `batch-transformer`
- `image-file-input`
- `image-queue`
- `queue-item`
- `item-status`
- `item-error`
- `transform-width`
- `transform-height`
- `transform-rotation`
- `transform-format`
- `transform-quality`
- `start-processing`
- `queue-progress`
- `progress-count`
- `queue-summary`
- `transformed-download`

Implement the interface in `src/App.jsx` using the `react-js` starter.
Use browser image and Canvas APIs; no backend is required.
