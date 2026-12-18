Build an accessible fruit autocomplete combobox.

* **Input**: Provide a text input with the accessible name "Fruit" and the `combobox` role.
* **Suggestions**: Use the following available options:
  * Mango
  * Mandarin
  * Peach
  * Pear
* **Filtering**: Typing filters suggestions by their text.
* **Keyboard Navigation**:
  * `ArrowDown` moves the active option forward through the suggestions.
  * `ArrowUp` moves the active option backward through the suggestions.
  * The active option must be exposed through `aria-activedescendant`.
  * The active option must have `aria-selected="true"`.
  * `Enter` selects the active option and updates the input value.
  * `Escape` dismisses the suggestions and clears the active option.
* **Accessibility**:
  * The input must expose its expanded state through `aria-expanded`.
  * The input must use `aria-controls` to reference the suggestions list.
  * Suggestions must use the `listbox` role.
  * Individual suggestions must use the `option` role.
* **Initial State**: Suggestions are closed and no option is active.

For `base-next-js`, implement the UI in `app/page.jsx` as a client component (`"use client"`).