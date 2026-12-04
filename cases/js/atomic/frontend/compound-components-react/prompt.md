# Compound Component Architecture

Build a reusable, accessible Tabs component family using the compound component pattern in React.

The component family must share state between its subcomponents without requiring consumers to pass state or callbacks through every component.

## Requirements

1. Expose the following compound component API:
   - `Tabs.Root`
   - `Tabs.List`
   - `Tabs.Trigger`
   - `Tabs.Content`

2. `Tabs.Root` must support both controlled and uncontrolled usage:
   - Controlled: `value` and `onValueChange`.
   - Uncontrolled: `defaultValue`.
   - When neither is provided, select the first enabled trigger.
   - Do not maintain a separate internal selected value in controlled mode.

3. `Tabs.Trigger` must:
   - Accept a required, non-empty `value`.
   - Select its associated tab when clicked.
   - Expose the selected state through `aria-selected`.
   - Use roving tab focus: the selected trigger has `tabIndex={0}`, and other triggers have `tabIndex={-1}`.
   - Support the native `disabled` attribute.

4. `Tabs.Content` must:
   - Accept a required, non-empty `value`.
   - Display only when its value matches the selected tab.
   - Use `role="tabpanel"` and an accessible relationship to its trigger.

5. Composition rules:
   - All compound components must be rendered inside `Tabs.Root`.
   - Triggers must be rendered inside `Tabs.List`.
   - Every trigger and content must have a matching, non-empty value.
   - Invalid component placement must produce a clear error.

6. Keyboard behavior:
   - Horizontal tabs: ArrowRight and ArrowLeft move between enabled triggers.
   - Vertical tabs: ArrowDown and ArrowUp move between enabled triggers.
   - Home moves focus and selection to the first enabled trigger.
   - End moves focus and selection to the last enabled trigger.
   - Arrow navigation wraps at both ends.
   - Disabled triggers must be skipped.
   - Keyboard navigation must update selection and focus.

7. `Tabs.Root` must accept an `orientation` prop with `horizontal` as the default and `vertical` as the alternative.

## Behavior

- Clicking a trigger selects its matching content.
- In uncontrolled mode, selection is managed internally.
- In controlled mode, selection changes are reported through `onValueChange`; the displayed selection remains controlled by the `value` prop.
- Changing the controlled `value` must update the selected trigger and visible content.
- Keyboard navigation must work without using the mouse.
- Disabled triggers must never become selected through click or keyboard navigation.

## Interface

Use these accessibility attributes:

- Root: `data-testid="tabs-root"`
- List: `role="tablist"`
- Trigger: `role="tab"`
- Content: `role="tabpanel"`

Implement the component family and a small demonstration interface in `src/App.jsx`.

Export both `Tabs` and `App` as named exports.
