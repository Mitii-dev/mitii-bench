# Dockable Window Workspace

Build a dockable multi-panel workspace in `src/App.jsx`.

Users must be able to rearrange workspace panels, move them between dock regions, detach them into floating windows, resize dock regions, and restore the saved layout after a reload.

## Workspace panels

Provide four panels:

- Navigation
- Editor
- Inspector
- Console

Initially place them as follows:

| Panel      | Initial location |
| ---------- | ---------------- |
| Navigation | Left             |
| Editor     | Center           |
| Inspector  | Right            |
| Console    | Bottom           |

## Docking and undocking

Provide four dock zones:

- Left
- Center
- Right
- Bottom

Requirements:

- Each zone must accept panels through HTML drag-and-drop.
- Dropping a panel into a zone moves it into that zone.
- Dropping a panel onto another panel in a zone inserts it at the target panel's position.
- A panel must exist in exactly one location at a time.
- Provide a control on every panel to undock it into a floating window.
- Provide controls to dock a floating panel into each of the four zones.
- Floating panels must remain visible and draggable within the workspace.
- Empty dock zones must remain available as drop targets.

## Reordering

- Provide controls to move a panel earlier or later within its current zone.
- Reordering must not duplicate or remove panels.
- Reordering must update the rendered panel order and saved layout.

## Resizing

- Provide an accessible range input for resizing left, right, and bottom dock zones.
- Left and right widths must be constrained to 180–480 pixels.
- Bottom height must be constrained to 120–360 pixels.
- Resizing a zone must affect all panels currently docked in that zone.
- The range input must expose an accessible label and current value.

## Persistence and restoration

Persist the complete layout in localStorage using this key:

`docking-layout-workspace`

Use this data shape:

{
"version": 1,
"panels": {
"navigation": {
"zone": "left",
"order": 0,
"size": 240,
"x": 24,
"y": 24
}
}
}

The `panels` object must contain all four panel IDs:
`navigation`, `editor`, `inspector`, and `console`.

Each panel must have:

- `zone`: `left`, `center`, `right`, `bottom`, or `floating`
- `order`: a non-negative integer
- `size`: a finite number
- `x` and `y`: finite numbers used for floating-window positioning

Requirements:

- Save changes after docking, undocking, reordering, or resizing.
- Restore a valid saved layout on initial render.
- Ignore malformed JSON, unsupported versions, missing panels, invalid zones, and invalid numeric values.
- When stored data is invalid, restore the default layout.
- Provide a Reset layout control that restores the defaults and updates localStorage.

## Accessibility and test IDs

Use semantic buttons and range inputs with accessible labels.

Use these exact test IDs:

- `workspace`
- `dock-zone-left`
- `dock-zone-center`
- `dock-zone-right`
- `dock-zone-bottom`
- `dock-zone-floating`
- `panel-navigation`
- `panel-editor`
- `panel-inspector`
- `panel-console`
- `reset-layout`
- `layout-status`

Each panel must also expose a drag handle with an accessible name.

## Implementation constraints

- Implement the application in `src/App.jsx`.
- Export a named `App` component.
- Use React and browser APIs only; do not add dependencies.
- Keep styling in `App.jsx` using inline styles.
- Clean up any event listeners or subscriptions when the component unmounts.
