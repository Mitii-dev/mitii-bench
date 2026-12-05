# Virtualized Content

Build a high-volume content browser using React.

## Requirements

- Display a collection of 1,000 items with unique IDs, titles, descriptions, and variable dimensions.
- Support three layouts: virtualized list, grid, and masonry.
- Render only visible items and a reasonable overscan range.
- Support variable item sizes without overlapping content.
- Implement infinite scrolling that loads additional items in batches of 50.
- Prevent duplicate loading requests.
- Preserve scroll position when additional content is loaded or layouts change.
- Support keyboard navigation using Arrow keys, Home, End, and Enter.
- Automatically scroll focused items into view.
- Handle loading, error, retry, empty, and end-of-content states.
- Ensure the layout adapts to different viewport widths.

## Required Test IDs

Add these exact `data-testid` attributes:

- `content-browser`
- `content-count`
- `layout-controls`
- `layout-list`
- `layout-grid`
- `layout-masonry`
- `content-viewport`
- `content-item`
- `content-item-{id}`
- `loading-indicator`
- `infinite-loading-indicator`
- `loading-error`
- `retry-loading`
- `empty-state`
- `end-of-content`

Use stable item IDs for dynamically generated test IDs.

## Constraints

- Implement the application in `src/App.jsx`.
- Use React functional components and hooks.
- Keep styling inside `src/App.jsx`.
- Do not use third-party virtualization libraries.
- Ensure all layouts and interactions work together.
