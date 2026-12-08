# Geofence Rule Builder

Build a React interface for defining geofences and evaluating entry and exit events from sample GPS coordinates.

## Geofence creation

Support two geofence shapes:

- **Circle:** A latitude, longitude, and radius in meters.
- **Polygon:** Three or more latitude/longitude coordinate pairs.

Each geofence must have a name and shape. Validate required fields, positive circle radius, valid coordinate values, and polygons with at least three valid vertices. Reject duplicate geofence names.

## Coordinate evaluation

- Provide a multiline input for sample coordinates, one `latitude,longitude` pair per line.
- Process samples in their entered order.
- Evaluate every sample against every configured geofence.
- Use geographic distance for circular geofences and point-in-polygon containment for polygon geofences.
- Detect transitions independently for each geofence:
  - `ENTER` when a coordinate changes the geofence state from outside to inside.
  - `EXIT` when a coordinate changes the state from inside to outside.
- Do not emit an event when the state has not changed.
- Treat the initial state of each geofence as outside.
- Preserve the last evaluated state when another batch of samples is processed.

## Results

Display:

- The configured geofences and their shapes.
- Each geofence's current `INSIDE` or `OUTSIDE` state.
- An event log containing the event type, geofence name, sample coordinate, and sample number.
- Validation errors when geofence definitions or sample coordinates are invalid.

An invalid sample batch must not partially update geofence states or append events.

## Required test IDs

- `geofence-builder`
- `geofence-name`
- `geofence-shape`
- `circle-latitude`
- `circle-longitude`
- `circle-radius`
- `polygon-coordinates`
- `add-geofence`
- `geofence-list`
- `geofence-item`
- `sample-coordinates`
- `evaluate-samples`
- `event-log`
- `geofence-state`
- `error-message`

For the `react-js` starter, implement the interface in `src/App.jsx`. Keep styling in the component; do not create a separate CSS file.
