# Browser Geolocation Session Tracker

Build a React application that tracks a user's location during a session using the browser Geolocation API. The application must request explicit user consent before accessing location and provide controls to pause, resume, and export recorded location data.

## Requirements

### 1. Consent and permissions

- Display a clear explanation that the application will access the user's location.
- Require an explicit consent checkbox before enabling the Start Tracking action.
- Do not call the Geolocation API before the user starts tracking after granting consent.
- Handle unavailable geolocation support and permission errors with visible messages.
- If consent is withdrawn during tracking, stop location updates.

### 2. Location tracking

- Use `navigator.geolocation.watchPosition()` to receive location updates.
- Request high-accuracy location data.
- Display the current latitude and longitude.
- Display the reported accuracy in meters.
- Show the timestamp of the latest location update.
- Maintain a session history of received location points.

Each recorded point must contain:

- `latitude`
- `longitude`
- `accuracy`
- `timestamp`

### 3. Session controls

- Provide Start Tracking, Pause, Resume, and End Session actions.
- Pause must stop receiving location updates without deleting recorded points.
- Resume must restart location updates and preserve the existing session history.
- End Session must stop location updates while preserving recorded points.
- Prevent duplicate active location watchers.
- Show the current session state: idle, requesting, tracking, paused, completed, or error.

### 4. Data export

- Provide an Export Data action when at least one location point has been recorded.
- Export the session as a downloadable JSON file.
- The JSON must contain `startedAt`, `exportedAt`, and `points`.
- Each point must contain latitude, longitude, accuracy, and timestamp.

### 5. Error handling and cleanup

- Display a useful error when location permission is denied.
- Handle unavailable geolocation support and other location errors.
- Do not add location points after tracking has been paused or ended.
- Clear active geolocation watchers when tracking stops.
- Clean up active watchers when the component unmounts.

## Implementation

Implement the application in `src/App.jsx` and export a named `App` component.

Use React state and browser APIs. Do not add external dependencies or separate CSS files.
