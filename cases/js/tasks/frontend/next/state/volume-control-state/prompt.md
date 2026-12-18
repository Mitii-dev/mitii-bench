Implement a Volume Control component.

- **Volume Display**: Displays the current volume as a percentage, from 0% to 100%.
- **Increase Volume Button**: Increases the volume by 10 percentage points.
- **Decrease Volume Button**: Decreases the volume by 10 percentage points.
- **Mute Button**: Mutes the volume and displays 0% without losing the previously selected volume level.
- **Unmute Button**: Restores the volume to the level selected before muting.
- The initial volume must be 50%.
- Volume adjustments must stay within the 0% to 100% range.
- The displayed volume must update whenever the volume changes.
- Muting and unmuting must preserve and restore the previous volume level.

Use these button labels:

- "Increase volume"
- "Decrease volume"
- "Mute"
- "Unmute"

Display the current level using the format `Volume: {value}%`.

For `next-js`, implement the page in `app/page.js` as a Client Component.
