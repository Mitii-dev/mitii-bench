Implement accessible skip navigation in `app/page.jsx`.

### Requirements

- Add a skip link that allows keyboard users to bypass repeated
  navigation content.
- Its accessible name must be "Skip to main content".
- The skip link must be visually hidden when it is not focused.
- It must become visible when it receives keyboard focus.
- Activating the skip link must move focus to the main content.
- The main content must be identifiable as the page's main landmark.
- The skip link must work with keyboard navigation.

Do not add external dependencies.

For `base-next-js`, implement the UI in `app/page.jsx` as a client component (`"use client"`).