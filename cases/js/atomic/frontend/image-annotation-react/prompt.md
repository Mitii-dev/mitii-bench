# Image Annotation Review Tool

Build an interactive image annotation tool in `src/App.jsx` using React.

## Objective

Allow users to annotate a sample image with bounding boxes and polygons, review annotations, validate their labels and geometry, and export valid annotation data as JSON.

## 1. Image annotation workspace

- Display a deterministic sample image with an SVG overlay for annotations.
- Support two annotation tools: **Bounding Box** and **Polygon**.
- Keep the image and annotation overlay aligned when the workspace is resized.
- Store all annotation coordinates as normalized values between `0` and `1`, independent of the displayed image dimensions.

### Bounding boxes

- Allow users to click and drag on the image to draw a bounding box.
- Support dragging in any direction.
- Store the box as:
  - `x`: normalized left coordinate.
  - `y`: normalized top coordinate.
  - `width`: normalized width.
  - `height`: normalized height.
- Keep the box within the image boundaries.
- Reject boxes with zero or negligible width or height.

### Polygons

- Allow users to select the polygon tool and click the image to add vertices.
- Display the vertices and connecting lines while the polygon is being created.
- Provide a control to finish the polygon.
- Require at least three distinct vertices.
- Reject polygons with zero area.
- Keep all polygon vertices within the image boundaries.
- Store polygon vertices as normalized `{ x, y }` coordinate pairs.

## 2. Annotation labels

- Provide a label input used when creating an annotation.
- Store the entered label with the annotation.
- Validate labels using these rules:
  - Must not be empty.
  - Must not contain leading or trailing whitespace.
  - Maximum length is 40 characters.
  - Must match `^[a-z][a-z0-9_-]*$`.
- Do not silently modify invalid labels.
- Allow annotations with invalid labels to remain visible in the review list so users can correct the input and run validation.

## 3. Annotation review

- Display all completed annotations in a review list.
- Show each annotation's ID, type, and label.
- Render bounding boxes and polygons over the sample image.
- Allow users to remove individual annotations.
- Removing an annotation must also remove its corresponding overlay.
- Changing annotation data must invalidate any previous validation result and exported JSON.

## 4. Validation

Provide a validation action that checks every annotation.

Validate:

- Label presence, format, and maximum length.
- Annotation type.
- Bounding-box coordinates, dimensions, and image boundaries.
- Polygon vertex count, distinct vertices, coordinate boundaries, and non-zero area.

Display a clear success message when all annotations are valid.

When validation fails:

- Display actionable validation errors.
- Identify the affected annotation.
- Do not generate or retain an export containing invalid annotations.

## 5. JSON export

Provide an export action that generates formatted JSON only when all annotations are valid.

Use this exact output structure:

```json
{
  "image": "sample-image",
  "annotations": [
    {
      "id": "annotation-1",
      "type": "box",
      "label": "vehicle",
      "geometry": {
        "x": 0.1,
        "y": 0.2,
        "width": 0.3,
        "height": 0.25
      }
    },
    {
      "id": "annotation-2",
      "type": "polygon",
      "label": "person",
      "geometry": {
        "points": [
          { "x": 0.2, "y": 0.2 },
          { "x": 0.4, "y": 0.2 },
          { "x": 0.3, "y": 0.5 }
        ]
      }
    }
  ]
}
```

- Include every valid annotation in the exported data.
- Provide a read-only area displaying the generated JSON.
- Provide a download action that downloads the JSON as `image-annotations.json`.
- Do not allow downloading before a successful export.
- Clear the previous export whenever annotation data changes.

## 6. Required test IDs

Use these exact `data-testid` attributes:

- `annotation-stage`
- `annotation-tool-box`
- `annotation-tool-polygon`
- `annotation-label`
- `finish-polygon`
- `annotation-list`
- `annotation-item`
- `remove-annotation`
- `validate-annotations`
- `validation-result`
- `export-annotations`
- `export-json`
- `download-export`
- `annotation-error`

## Constraints

- Implement the feature in `src/App.jsx`.
- Export the React component using the starter's expected export convention.
- Use React state to manage annotations and temporary drawing state.
- Use an SVG overlay to render annotation geometry.
- Convert pointer positions into normalized image coordinates.
- Keep the implementation deterministic.
- Use a local sample image; do not depend on external image URLs or APIs.
- Do not use a backend, database, or third-party annotation library.
- Keep styling inside the React component. Do not create a separate CSS file.
- Keep the implementation focused on image annotation, validation, review, and export.
