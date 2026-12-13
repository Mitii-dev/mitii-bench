Create an accessible pagination component for a list of team members.

Requirements:

- Display a list of seven team members:
  - Ada Lovelace
  - Alan Turing
  - Grace Hopper
  - Katherine Johnson
  - Margaret Hamilton
  - Tim Berners-Lee
  - Dennis Ritchie
- Display three team members per page.
- Provide pagination controls inside a semantic navigation landmark with the accessible name "Pagination".
- Provide buttons for each page with accessible names "Page 1", "Page 2", and "Page 3".
- Provide "Previous page" and "Next page" buttons.
- Selecting a page button must display the corresponding team members.
- The currently selected page button must have `aria-current="page"`.
- Only the currently selected page button should have the `aria-current` attribute.
- The Previous page button must be disabled on the first page.
- The Next page button must be disabled on the last page.
- Previous and Next must navigate between pages when enabled.

Implement the UI in `app/page.jsx` as a Next.js App Router page.

Use a Client Component where needed for interactive behavior. Do not add unnecessary dependencies.
