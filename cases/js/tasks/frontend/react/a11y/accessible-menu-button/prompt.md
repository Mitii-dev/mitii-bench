Build an accessible menu button in `src/App.jsx`.

- **Menu Button**: Provide a button named "Account options".
- **Menu**: Include three menu items: View profile, Settings, and Help.
- **ARIA Semantics**:
  - The trigger must expose `aria-haspopup="menu"`.
  - The trigger must expose its expanded state through `aria-expanded`.
  - The trigger must use `aria-controls` to reference the menu.
  - The menu must use the `menu` role.
  - Individual items must use the `menuitem` role.
- **Keyboard Navigation**:
  - Activating the button opens the menu and focuses the first item.
  - `ArrowDown` moves focus to the next menu item.
  - `ArrowUp` moves focus to the previous menu item.
  - Navigation wraps between the first and last items.
  - Pressing `ArrowDown` on the closed trigger opens the menu and focuses the first item.
  - Pressing `ArrowUp` on the closed trigger opens the menu and focuses the last item.
- **Selection**:
  - Clicking a menu item or activating it with Enter or Space selects it.
  - The menu closes after selection.
  - Display the selected item.
  - Return focus to the trigger.
- **Escape**:
  - Pressing `Escape` closes the menu without selecting an item.
  - Return focus to the trigger.
- **Initial State**: The menu is closed.

Keep the implementation focused on the menu-button interaction.
