# Resizable Multi-Panel Workspace

Build a workspace interface with nested, draggable split panes, configurable
size constraints, and persistent layout preferences.

Implement the application in `src/App.jsx`.

Export:

- `SplitPane`
- `App`

## Workspace layout

Create three panels:

- Navigation: left panel containing a navigation list.
- Editor: central panel containing an editor-like workspace.
- Inspector: right panel containing contextual details.

Use nested split panes:

- Outer split: Navigation and the remaining workspace.
- Inner split: Editor and Inspector.

## Resizing behavior

- Each split pane must have a draggable separator.
- Dragging a separator must resize its adjacent panels.
- Resizing one split must not directly modify the size of the other split.
- Panel dimensions must update continuously while dragging.
- Pointer movement must not select text or trigger unwanted browser dragging.
- Stop tracking pointer movement when the pointer is released.
- Clean up active pointer listeners when the component unmounts.

## Constraints

Outer split:

- Navigation minimum width: 160px.
- Navigation maximum width: 360px.
- Remaining workspace minimum width: 480px.

Inner split:

- Editor minimum width: 320px.
- Inspector minimum width: 200px.
- Inspector maximum width: 420px.

The constraints must be enforced during pointer dragging and keyboard resizing.
If the available container size limits the configured maximum, the available
space and minimum sizes take precedence.

## Keyboard accessibility

Each separator must:

- Have `role="separator"`.
- Have an accessible label.
- Expose `aria-orientation`, `aria-valuenow`, `aria-valuemin`, and
  `aria-valuemax`.
- Be keyboard focusable.

For horizontal side-by-side panes:

- `ArrowLeft`: decrease the first panel width by 10px.
- `ArrowRight`: increase the first panel width by 10px.
- `Home`: set the first panel to its minimum width.
- `End`: set the first panel to its maximum permitted width.

Keyboard resizing must obey the same constraints as pointer resizing.

## Persistence

- Persist both split sizes in localStorage.
- Use the key `resizable-workspace-layout`.
- Store an object with numeric `navigation` and `inspector` properties.
- Restore saved sizes when the application initializes.
- Reject malformed or invalid stored layout values and use defaults.
- Persist layout changes after resizing.
- Provide a reset control that restores the default layout and updates
  persisted storage.

Default sizes:

- Navigation: 240px.
- Inspector: 280px.

## Required test IDs

- `workspace`
- `split-nav-content`
- `split-editor-inspector`
- `separator-nav-content`
- `separator-editor-inspector`
- `panel-navigation`
- `panel-editor`
- `panel-inspector`
- `reset-layout`
- `layout-status`

## Constraints

- Use React and the existing starter dependencies only.
- Keep styling in `src/App.jsx`; do not create a separate CSS file.
- Use stable panel dimensions and avoid layout shifts during dragging.
- Do not use CSS resize handles or native browser resizing.
- Ensure the layout works with nested split panes.
