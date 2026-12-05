# Image Metadata Inspector

## Goal

Inspect image dimensions and supported EXIF metadata, then export an image without embedded metadata.

## Starter

`react-js` — Vite + React — implement in `src/App.jsx`.

## Packages

`exifr` — image metadata parsing.

```bash
pnpm case:dry-run frontend-image-metadata-react
```

## How we check

- Recipes in `task.yaml` under `checks`:
- Hidden automated tests in `tests/` (injected only at check time)
- `solution/` is dry-run only (never shown to the agent)
