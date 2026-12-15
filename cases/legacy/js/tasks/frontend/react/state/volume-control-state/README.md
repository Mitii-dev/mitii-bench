# Volume Control State

## Goal

Implement a volume control that supports volume adjustments, muting, and restoring the previously selected volume.

## Ecosystem

`js`

## Starter

`react-js`

## How we check

- Initial volume is 50%.
- Increasing and decreasing volume updates the displayed percentage.
- Volume cannot exceed 100% or fall below 0%.
- Muting changes the displayed volume to 0%.
- Unmuting restores the previous volume.
- Muting after adjusting the volume restores the newly selected level.

## Local verify

```bash
pnpm case:validate
pnpm case:dry-run frontend-volume-control-state-react
```
