# Nested Dashboard Routes

## Goal

Implement nested dashboard routing with a shared parent layout and multiple child pages.

## Ecosystem

`js`

## Starter

`react-js`

## How we check

- The dashboard initially displays its overview page.
- The dashboard layout and navigation are visible.
- Navigating to Activity displays the activity page inside the shared layout.
- Navigating back to Overview displays the overview page.
- The shared layout remains visible during navigation.
- Only the matching child page is displayed at a time.

## Local verify

```bash
pnpm case:validate
pnpm case:dry-run frontend-nested-dashboard-routes-react
```
