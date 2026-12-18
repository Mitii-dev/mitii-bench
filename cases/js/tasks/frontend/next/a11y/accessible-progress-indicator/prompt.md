# Accessible Progress Indicator

Add an accessible visual progress indicator to the existing page.

Requirements:

- Display a visual progress bar that reflects the current value of the existing progress control.
- Expose the progress bar using the `progressbar` accessibility role.
- Set `aria-valuenow` to the current numeric progress value.
- Keep the visual progress and `aria-valuenow` synchronized whenever the progress value changes.

Preserve the existing page content and styling where practical.

For the Next.js App Router starter, implement the page in `app/page.jsx`.
