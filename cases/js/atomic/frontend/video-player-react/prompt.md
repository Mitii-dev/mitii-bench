# Video Player

Build a complete, accessible video player in `src/App.jsx` using React.

## Video playback

- Render a video player with play/pause, mute/unmute, volume, and playback controls.
- Display the current playback time and total duration.
- Support seeking through a range input.
- Provide playback speeds of 0.5x, 0.75x, 1x, 1.25x, 1.5x, and 2x.
- Handle loading, playing, paused, ended, and playback-error states.
- Provide a retry action when video playback fails.

## Captions

- Provide a captions toggle.
- Display the active caption based on the current video timestamp.
- Hide caption text when captions are disabled.
- Keep caption state synchronized when the user seeks or playback time changes.

## Transcript

- Display timestamped transcript segments.
- Highlight the segment corresponding to the current playback position.
- Clicking a transcript segment must seek the video to that segment's timestamp.
- Allow transcript visibility to be toggled.

## Keyboard accessibility

Support these shortcuts when the player is focused:

- Space: play or pause.
- ArrowLeft: seek backward 5 seconds.
- ArrowRight: seek forward 5 seconds.
- M: toggle mute.
- C: toggle captions.

Do not intercept keyboard shortcuts while the user is typing in an input, textarea, or select.

## Media Session

- Integrate with the browser Media Session API when available.
- Set the current video's title and artist metadata.
- Register play, pause, and seek backward/forward actions where supported.
- Keep the Media Session playback state synchronized with the player.
- The player must continue working when Media Session is unavailable.

## Required test IDs

Use these exact test IDs:

- `video-player`
- `video-element`
- `play-pause`
- `mute-toggle`
- `volume-control`
- `seek-bar`
- `playback-speed`
- `captions-toggle`
- `captions`
- `transcript`
- `transcript-toggle`
- `playback-status`
- `retry-playback`

## Accessibility and implementation

- Use semantic buttons and labelled inputs.
- Make the player keyboard accessible.
- Expose toggle states using `aria-pressed`.
- Prevent seeking beyond the video's duration or below zero.
- Clean up event listeners and Media Session action handlers.
- Handle unsupported browser APIs without crashing.

Implement the complete experience in `src/App.jsx`. Do not create separate CSS files.
