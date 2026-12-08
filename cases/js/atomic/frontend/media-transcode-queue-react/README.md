# Media Transcoding Job Console

## Goal

Manage simulated media conversion jobs with output presets, concurrency limits, progress tracking, and failure retries.

## Starter

`react-js` — Vite + React — implement in `src/App.jsx`.

## Packages

_None beyond the starter._

```bash
pnpm case:dry-run frontend-media-transcode-queue-react
```

## How we check
- Build and test `checks` in `task.yaml`
- Hidden automated tests in `tests/` (injected only at check time)
- Required UI markers checked through `testid`:
- `solution/` is dry-run only (never shown to the agent)