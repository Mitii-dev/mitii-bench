# Map Marker Clustering Explorer

Build an interactive map-marker explorer that groups nearby locations into clusters and updates those groups as the user changes the viewport or filters locations.

## Requirements

- Render a map viewport containing a fixed sample dataset of location markers.
- Group nearby visible markers into clusters. Display each cluster's location count.
- Display individual markers when they are not grouped with other markers.
- Clicking a cluster must zoom into and center the viewport around that cluster. Recalculate clusters after the zoom.
- Provide Zoom In and Zoom Out controls. Keep zoom within the range 1–4.
- Provide North, South, East, and West controls to pan the viewport. Recalculate visible markers and clusters after panning.
- Provide a category filter with `All`, `Food`, `Parks`, and `Transit` options. Filtering must update both markers and clusters.
- Show the current zoom level, visible location count, and cluster count.
- Keep all map data local; no external map service or API is required.
- Ensure controls have accessible names and the category filter has an associated label.

## Required test IDs

- `map-viewport`
- `map-marker`
- `map-cluster`
- `zoom-in`
- `zoom-out`
- `pan-north`
- `pan-south`
- `pan-east`
- `pan-west`
- `category-filter`
- `zoom-level`
- `visible-count`
- `cluster-count`

For the `react-js` starter, implement the UI in `src/App.jsx`.
