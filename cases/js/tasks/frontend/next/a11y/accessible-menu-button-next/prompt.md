Build an accessible menu button in the Next.js application.

Implement the UI in `app/page.jsx` using the Next.js App Router.

### Requirements

1. **Menu trigger**
   - Display a button named "Account options".
   - Use `aria-haspopup="menu"`.
   - Maintain the correct `aria-expanded` value.
   - Associate the trigger with the menu using `aria-controls`.

2. **Menu semantics**
   - The menu must use `role="menu"`.
   - Each menu item must use `role="menuitem"`.
   - Include these three items:
     - View profile
     - Settings
     - Help
   - The menu must initially be closed.

3. **Opening and focus**
   - Clicking the trigger opens the menu.
   - Opening the menu focuses the first item.
   - ArrowDown on the closed trigger opens the menu and focuses the first item.
   - ArrowUp on the closed trigger opens the menu and focuses the last item.

4. **Keyboard navigation**
   - ArrowDown moves focus to the next menu item.
   - ArrowUp moves focus to the previous menu item.
   - Navigation must wrap between the first and last items.

5. **Selection**
   - Clicking a menu item selects it.
   - Enter and Space activate the focused menu item.
   - After selection, close the menu and display the selected item.
   - Return focus to the trigger.

6. **Dismissal**
   - Pressing Escape closes the menu without selecting an item.
   - Return focus to the trigger.
