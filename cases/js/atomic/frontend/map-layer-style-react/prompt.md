# Map Layer Styling Studio

Build a React interface for configuring map layers and previewing their styles at different zoom levels.

## Layer configuration

Provide three sample layers: Places, Roads, and Water. Each layer must have:

- An independent visibility setting.
- A minimum and maximum zoom level, using integer values from 0 to 22.
- Category-based symbol rules. Each rule must configure a symbol color and size.
- A label visibility setting.
- A label field selection, supporting at least `name` and `category`.

## Symbol rules

- Show the available symbol categories for the selected layer.
- Allow the user to select a category, edit its color and size, and apply the rule.
- Keep rules independent between categories and layers.
- Reflect applied symbol styles in the preview.

## Zoom and preview behavior

- Provide a map zoom control with integer values from 0 to 22.
- A layer is rendered only when it is visible and the current zoom is between its minimum and maximum zoom levels, inclusive.
- Changing a layer's zoom range must update the preview.
- Changing a layer's visibility must update the preview immediately.
- Display sample features for the visible layers.
- Apply the selected category's symbol color and size to each feature.
- Display labels only when labels are enabled for that layer, using the selected label field.

## Validation

- Minimum and maximum zoom values must be integers from 0 to 22.
- A layer's minimum zoom cannot exceed its maximum zoom.
- Invalid zoom changes must not corrupt the existing layer configuration.

## Required test IDs

- `map-layer-studio`
- `layer-list`
- `layer-item`
- `layer-visibility`
- `min-zoom`
- `max-zoom`
- `symbol-category`
- `symbol-color`
- `symbol-size`
- `apply-symbol-rule`
- `labels-enabled`
- `label-field`
- `map-zoom`
- `map-preview`
- `preview-feature`
- `feature-symbol`
- `feature-label`
- `error-message`

For the `react-js` starter, implement the interface in `src/App.jsx`. Keep styling in the component; do not create a separate CSS file.
