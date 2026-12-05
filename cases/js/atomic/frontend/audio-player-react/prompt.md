# Audio Player

Build a complete audio player application using React. The application
must support playlist management, queue operations, advanced playback
controls, waveform seeking, transcript synchronization, browser media
session integration, and audio playback recovery.

Implement the application in `src/App.jsx` using the existing React
starter.

## Requirements

### 1. Audio Playback

- Play and pause the currently selected audio track.
- Support previous and next track navigation.
- Display the current track title, artist, and duration.
- Update playback progress while audio is playing.
- Support seeking to a specific playback position.
- Handle audio loading and playback errors.
- Handle the end of a track according to the selected repeat mode.

### 2. Playlists

- Provide multiple playlists containing different tracks.
- Allow users to switch between playlists.
- Display the tracks belonging to the selected playlist.
- Allow users to select and play individual tracks.
- Keep the selected track and playlist state synchronized.

### 3. Queue Management

- Display the upcoming playback queue.
- Allow users to add tracks to the queue.
- Allow users to remove tracks from the queue.
- Allow users to clear the queue.
- Update playback navigation when queue contents change.
- Prevent invalid playback selection when the queue is empty.

### 4. Shuffle and Repeat

- Implement shuffle playback.
- Prevent shuffle from selecting the currently playing track when
  another track is available.
- Provide three repeat modes:
  - Off: stop after the final track.
  - One: replay the current track.
  - All: continue from the beginning after the final track.
- Display the active shuffle and repeat states.

### 5. Waveform

- Display a visual waveform for the current track.
- Make the waveform interactive.
- Allow users to seek by selecting a position on the waveform.
- Reflect the current playback position in the waveform.
- Keep waveform progress synchronized with audio playback.

### 6. Playback Speed

- Provide playback speeds of 0.5x, 0.75x, 1x, 1.25x,
  1.5x, 1.75x, and 2x.
- Update the actual audio playback rate when the selected speed changes.
- Display the currently selected speed.

### 7. Media Session Integration

- Integrate with the browser Media Session API when available.
- Update media metadata when the current track changes.
- Register play, pause, previous-track, and next-track action handlers.
- Update the playback state.
- Ensure unsupported Media Session APIs do not break the application.

### 8. Transcript

- Display transcript segments for the current track.
- Associate each segment with a playback timestamp.
- Highlight the currently active transcript segment.
- Allow users to select a transcript segment to seek to its timestamp.
- Update the highlighted segment as playback progresses.

### 9. Playback Recovery

- Handle audio loading and playback failures.
- Display an error state when playback fails.
- Provide a retry action.
- Preserve the last known playback position when retrying.
- Restore playback from the saved position when audio metadata becomes
  available again.
- Avoid duplicate recovery operations.

### 10. Accessibility and State Handling

- Use semantic buttons and accessible labels.
- Ensure controls are keyboard accessible.
- Provide meaningful empty, loading, playing, paused, and error states.
- Handle empty playlists and empty queues.
- Avoid invalid state transitions and stale playback updates.

## Interface Requirements

The main player must contain:

- Playlist selector and playlist track list.
- Current track information.
- Play/pause and track navigation controls.
- Waveform with seek interaction.
- Current time and total duration.
- Shuffle and repeat controls.
- Playback speed selector.
- Queue panel with management controls.
- Transcript panel with active segment highlighting.
- Playback recovery and error feedback.

Add the following test IDs:

- `audio-player`
- `playlist-selector`
- `playlist-tracks`
- `playback-controls`
- `play-pause`
- `previous-track`
- `next-track`
- `waveform`
- `seek-bar`
- `shuffle-toggle`
- `repeat-toggle`
- `playback-speed`
- `queue`
- `clear-queue`
- `transcript`
- `retry-playback`
- `playback-status`

## Implementation Constraints

- Use React and the native HTML Audio API.
- Implement the application in `src/App.jsx`.
- Do not require external audio-player libraries.
- Keep styling inside the main component.
- Use stable keys when rendering lists.
- Clean up Media Session handlers and event listeners when necessary.
- Ensure the application builds successfully.
