# Application Navigation Shell

Build a responsive application navigation shell in `src/App.jsx` using React.

## 1. Responsive navigation

- Provide desktop sidebar navigation and a mobile navigation layout.
- Support Home, Projects, Reports, and Settings.
- Use a responsive layout that adapts to narrow screens.
- Indicate the active route in navigation.
- Keep navigation usable when the viewport is narrow.
- Provide an accessible mobile navigation toggle.

Required test IDs:

- `navigation-shell`
- `desktop-navigation`
- `mobile-navigation`
- `mobile-navigation-toggle`

## 2. Nested routes and deep links

Support these routes:

- `/home`
- `/projects`
- `/projects/active`
- `/projects/archived`
- `/reports`
- `/reports/usage`
- `/reports/activity`
- `/settings`
- `/settings/profile`
- `/settings/preferences`

Requirements:

- Navigation must update the browser URL.
- Directly opening a supported URL must render the correct view.
- Browser back and forward navigation must update the displayed route.
- Unknown paths must show a not-found view with a way to return home.
- Do not require a full-page reload for internal navigation.

Required test IDs:

- `route-content`
- `route-not-found`

## 3. Breadcrumbs

- Display breadcrumbs that reflect the current nested route.
- Each ancestor breadcrumb must navigate to its corresponding route.
- The current breadcrumb must be identifiable as the current page.
- Do not display invalid or unrelated ancestors.

Required test ID:

- `breadcrumb-navigation`

## 4. Navigation overflow

- Keep the primary navigation usable when available space is limited.
- Move secondary navigation entries into an overflow menu when needed.
- Provide an accessible menu trigger and menu items.
- Selecting an overflow item must navigate to its route.
- Close the overflow menu after navigation and when Escape is pressed.

Required test IDs:

- `overflow-menu`
- `overflow-menu-toggle`

## 5. URL state and navigation search

- Support a `?q=` query parameter for navigation search.
- Initialize the search input from the URL.
- Updating the search input must update the URL without reloading.
- Preserve the current route when changing the search query.
- Support a `?tab=` parameter on the Reports view.
- The selected report tab must be reflected in the URL and restored on direct load.

Required test IDs:

- `navigation-search`
- `report-tab-usage`
- `report-tab-activity`

## 6. Keyboard accessibility

- Use semantic links or buttons for navigation.
- All navigation controls must be keyboard reachable.
- Support ArrowUp and ArrowDown to move through navigation items.
- Support Home and End to move to the first and last navigation items.
- Escape must close open navigation menus.
- Expose the active route with `aria-current="page"`.
- Maintain visible focus indicators.

## 7. View transitions

- Use the View Transitions API when `document.startViewTransition` is available.
- Fall back to normal navigation when the API is unsupported.
- Navigation must still complete if the transition API throws.
- Expose transition activity through a status element.

Required test ID:

- `view-transition-status`

## 8. Implementation constraints

- Implement the application in `src/App.jsx`.
- Use React and browser APIs; do not add external dependencies.
- Keep styling inside the component.
- Export `App` as both a named and default export.
- Keep route matching and navigation behavior deterministic.
- Clean up event listeners and avoid full-page reloads for internal routes.
