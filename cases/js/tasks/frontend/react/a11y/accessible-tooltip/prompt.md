Build an accessible tooltip component in the React application.

### Requirements

1. **Trigger**
   - Display a focusable button named "More information".
   - Associate the trigger with the tooltip using `aria-describedby`.
   - The referenced tooltip element must have a unique ID.

2. **Tooltip**
   - Use `role="tooltip"`.
   - Display a short explanatory message.
   - The tooltip must initially be hidden.

3. **Activation**
   - Show the tooltip when the pointer enters the trigger.
   - Show the tooltip when the trigger receives keyboard focus.
   - Keep the tooltip visible while the pointer moves from the trigger
     onto the tooltip itself.

4. **Dismissal**
   - Hide the tooltip when the pointer leaves both the trigger and
     tooltip.
   - Hide the tooltip when keyboard focus leaves the trigger.
   - Pressing Escape while the trigger is focused must dismiss the tooltip.
   - Escape dismissal must not move focus away from the trigger.

5. **Accessibility**
   - Maintain the `aria-describedby` relationship while the tooltip
     is hidden or visible.
   - The tooltip must not receive keyboard focus.
