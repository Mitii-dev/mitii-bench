Build an accessible product carousel in the existing React application.

Requirements:

- Expose the carousel as a region with the accessible name "Featured products".
- Expose the active slide as a group named "Slide N of 3", where N is its position.
- Provide keyboard-operable Previous slide and Next slide buttons, using those exact accessible names.
- Announce manually selected slides through a polite status region using the text "Slide N of 3".
- Automatically advance to the next slide every 3 seconds, wrapping from the last slide to the first.
- Provide a pause/resume button. While rotating, its accessible name must be "Pause automatic slide rotation". While paused, it must be "Resume automatic slide rotation".
- Pausing must stop automatic rotation. Resuming must restart it.

Implement the UI in `src/App.jsx`.
