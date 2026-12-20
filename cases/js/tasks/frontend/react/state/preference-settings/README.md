# Preference Settings

## Goal

Implement preference settings that allow users to toggle individual preferences or enable and disable all preferences together.

## Ecosystem

`js`

## Starter

`react-js`

## How we check

- Email and Push Notifications are enabled initially.
- SMS Notifications are disabled initially.
- Toggling an individual preference updates its state and the enabled count.
- Enable All activates all three preferences and sets the count to 3.
- Disable All deactivates all three preferences and sets the count to 0.
- Individual preferences can still be toggled after using the bulk controls.
- The enabled count always reflects the number of enabled preferences.

## Local verify

```bash
pnpm case:validate
pnpm case:dry-run frontend-preference-settings-react
```
