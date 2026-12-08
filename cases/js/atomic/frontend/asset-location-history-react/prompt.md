# Asset Location History Viewer

Build a focused asset-location history viewer that replays timestamped positions and identifies stops, missing-data intervals, and unusually fast movement.

## Track data

Use a fixed local dataset containing at least 10 chronologically ordered positions.

Each position contains:

- `id`: unique position identifier.
- `timestamp`: ISO 8601 timestamp.
- `x`: east/west coordinate in kilometers.
- `y`: north/south coordinate in kilometers.

Use a local coordinate system. Calculate distance between two positions using Euclidean distance:

`sqrt((x2 - x1)² + (y2 - y1)²)`

Do not use external APIs.

## Replay behavior

- Display the asset's route and timestamped positions.
- Provide a timeline range input that selects any recorded position.
- Display the selected position's timestamp and coordinates.
- Provide Previous position and Next position controls.
- Provide Play replay and Pause replay controls.
- Playback advances one recorded position every 700 milliseconds.
- Playback stops automatically at the final position.
- Seeking or manually stepping pauses playback.
- Disable Previous position at the first position and Next position at the last position.
- Clean up playback intervals when playback stops or the component unmounts.

## Event detection

Use the following exact rules.

### Stops

A stop is a consecutive group of at least three positions:

- Every position in the group must be within 0.15 km of the group's first position.
- The elapsed time between the first and last position must be at least 10 minutes.
- Report the first and last position indexes and the stop duration.

### Data gaps

A data gap occurs when the time between two consecutive positions is greater than 15 minutes.

Report the two position indexes and the elapsed gap duration.

### Unusual movement

Calculate the speed between every consecutive pair:

`speed = distance in kilometers / elapsed time in hours`

An interval is unusual when its speed is greater than 80 km/h.

Report the two position indexes and calculated speed.

### Event selection

- Display all detected events in a dedicated event list.
- Selecting an event must seek the replay to the event's first position.
- For a data gap or unusual movement, seek to the interval's starting position.
- Identify events affecting the currently selected position.

## Interface

Display:

- Asset route visualization.
- Replay timeline and current position.
- Current timestamp and coordinates.
- Current movement speed when a previous position exists.
- Detected stop, data-gap, and unusual-movement events.
- Event duration or speed where applicable.

Use accessible labels and button names for all interactive controls.

Keep the implementation deterministic and local. Implement the application in `src/App.jsx`, with styling in the component and no separate CSS file.
