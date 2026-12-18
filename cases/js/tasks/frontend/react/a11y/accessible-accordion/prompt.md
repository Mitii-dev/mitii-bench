
Build an accessible accordion.

* **Accordion Sections**: Shipping and Returns.
* **Behavior**:
  * Sections are collapsed by default.
  * Clicking a section button expands or collapses its panel.
  * Buttons must have the correct `aria-expanded` state.
  * Each button must use `aria-controls` to reference its associated panel.
  * Each panel must use `aria-labelledby` to reference its associated button.
  * The `aria-expanded` value must update whenever a section is toggled.
