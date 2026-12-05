# Map Planner

Build an interactive geographic planning tool in `src/App.jsx` using React.

## Map

- Render an interactive geographic map with a visible coordinate grid, geographic markers, and zoom controls.
- Support map-click interaction.
- Display nearby markers as clusters when they are close together. Zooming in must allow clusters to separate.
- Provide accessible controls and visible feedback for map interactions.

## Geofences

- Provide a mode to draw a geofence by clicking at least three points on the map.
- Allow users to finish or cancel the current drawing.
- Render completed geofences as polygons.
- Allow individual geofence vertices to be dragged to edit the boundary.
- Validate geofences: they must contain at least three distinct points, have non-zero area, and use coordinates within the supported geographic bounds.
- Display a clear validation state when a geofence is invalid.

## Route planning

- Provide a route-planning mode in which map clicks add waypoints.
- Display waypoints in their current route order and draw the route on the map.
- Allow users to move each waypoint up or down, and remove individual waypoints.
- Provide a way to add a waypoint using latitude and longitude inputs.
- Validate manually entered coordinates and reject values outside the supported map bounds.

## Distance summary

- Calculate the distance between consecutive waypoints using geographic coordinates and the Haversine formula.
- Display the total route distance and the number of waypoints.
- Update the route and distance summary whenever waypoints are added, removed, or reordered.

## Geographic bounds

Use this supported map area:

- Latitude: 37.70 through 37.82
- Longitude: -122.52 through -122.35

Coordinates outside these bounds must not be added to the route or geofence.

## Required interface

Provide these test IDs:

- `map-planner`
- `map-surface`
- `marker-cluster`
- `zoom-in`
- `zoom-out`
- `route-mode`
- `geofence-mode`
- `waypoint-list`
- `waypoint-count`
- `route-distance`
- `latitude-input`
- `longitude-input`
- `add-coordinate-waypoint`
- `geofence-status`
- `finish-geofence`
- `cancel-geofence`

Each waypoint must expose controls with accessible names that identify its action and waypoint, such as `Move ... up`, `Move ... down`, and `Remove ...`.

## Interaction requirements

- Map clicks add a waypoint in route mode and a vertex in geofence mode.
- Switching modes must not silently discard existing route waypoints or completed geofences.
- Invalid coordinate submissions must show an error and leave the route unchanged.
- A geofence with fewer than three distinct vertices must not be accepted as complete.
- Reordering or removing waypoints must immediately update the route and distance summary.
- All controls must be keyboard accessible.

Implement the complete interface and behavior in `src/App.jsx`. Do not require external map services, API keys, or network access.
