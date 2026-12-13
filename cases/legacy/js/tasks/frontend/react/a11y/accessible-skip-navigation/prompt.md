Implement accessible skip navigation in `src/App.jsx`.

### Requirements

- Add a skip link that allows keyboard users to bypass the page's
  repeated navigation or introductory content, it should have role link.
- The skip link must become visible when it receives keyboard focus.
- Its accessible name must be "Skip to main content".
- Activating the link must move focus to the main content.
- The main content must be identifiable as the page's main landmark using role main.
- Ensure the skip link works with keyboard navigation.

The skip link should be visually hidden when it is not focused, without
removing it from keyboard navigation or the accessibility tree.

Do not add external dependencies.
