Build an accessible tooltip in the Next.js application.

### Requirements

1. **Trigger**
   - Display a focusable button named "More information".
   - Associate the trigger with the tooltip using `aria-describedby`.
   - The tooltip must have a unique ID.

2. **Tooltip**
   - Use `role="tooltip"`.
   - Display a short explanatory message.
   - Initially, the tooltip must be hidden.

3. **Activation**
   - Show the tooltip when the pointer enters the trigger.
   - Show the tooltip when the trigger receives keyboard focus.
   - Keep the tooltip visible while the pointer moves from the
     trigger onto the tooltip.

4. **Dismissal**
   - Hide the tooltip when the pointer leaves both the trigger
     and tooltip.
   - Hide the tooltip when keyboard focus leaves the trigger.
   - Pressing Escape while the trigger is focused must dismiss
     the tooltip without moving focus away from the trigger.

5. **Accessibility**
   - Maintain the `aria-describedby` relationship whether the
     tooltip is visible or hidden.
   - The tooltip must not receive keyboard focus.

For `base-next-js`, implement the UI in `app/page.jsx` as a client component (`"use client"`)
