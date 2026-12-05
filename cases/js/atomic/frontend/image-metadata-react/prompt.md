# Image Metadata Inspector

Build an image metadata inspector in `src/App.jsx`.

## Requirements

1. Allow users to select JPEG, PNG, and WebP images.
2. Display a preview of the selected image.
3. Read supported image metadata using `exifr`.
4. Display:
   - File name
   - File format
   - File size
   - Image dimensions (width × height)
   - EXIF orientation, including a readable orientation description
   - Camera make and model when available
   - Capture date when available
5. Handle images without EXIF metadata without treating them as invalid images.
6. Reject unsupported file types and display a useful error.
7. Provide an export action that re-encodes the selected image as PNG using Canvas. The exported image must not retain the source image's embedded metadata.
8. Provide a download action for the exported PNG.
9. Clear the previous export whenever a different image is selected.
10. Display useful errors if image decoding or export fails.

## Interface

Use these exact test IDs:

- `metadata-file-input`
- `metadata-preview`
- `metadata-filename`
- `metadata-format`
- `metadata-file-size`
- `metadata-dimensions`
- `metadata-orientation`
- `metadata-camera`
- `metadata-captured-at`
- `metadata-status`
- `metadata-error`
- `export-clean-image`
- `download-clean-image`
- `export-result`

The export action must remain disabled until an image has loaded successfully. The download action must remain disabled until an export has been generated.

## Implementation

Implement the feature in `src/App.jsx` as a React component. Use `exifr` to read supported metadata and browser Canvas APIs to produce the metadata-free PNG. Keep styling in the component; do not add a separate CSS file.
