Build an accessible accordion interface.

* **Accordion Sections**: Shipping and Returns.
* **Initial State**: Both sections are collapsed.
* **Behavior**:
  * Clicking a section button expands or collapses its associated panel.
  * Each section can be expanded or collapsed independently.
  * Multiple sections can remain expanded simultaneously.
  * Each button must expose its current state through `aria-expanded`.
  * Each button must use `aria-controls` to reference its associated panel.
  * Each panel must use `aria-labelledby` to reference its associated button.
  * The panel must remain available in the document when collapsed, with its content hidden.

For `base-next-js`, implement the UI in `app/page.jsx` as a client component (`"use client"`).