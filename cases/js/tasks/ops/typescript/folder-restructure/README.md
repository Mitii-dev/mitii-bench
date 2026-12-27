# Restructure a 35-file TypeScript library

Hard TypeScript repair case. The agent starts with a working but messy layout: modules sit flat in `src/`, plus leftover `lib/` and `helpers/` folders.

## Starting state

`seed/` overlays `ts-lib` with 35 typechecking `.ts` files. `tsconfig.json` currently includes `src`, `lib`, and `helpers`.

## Prompt

The agent gets an explicit target tree and must move every module, rewrite imports, restore the starter `tsconfig.json` include/`rootDir`, and delete the leftover folders.

## How we check

- `typecheck` and `build` succeed.
- Every target path exists.
- Every old path is gone, including `lib/` and `helpers/`.
- `src/index.ts` re-exports from the new layout.
- `tsconfig.json` includes only `src/**/*.ts` and keeps `"strict": true`.
- Hidden tests import the moved modules and check a few runtime results.

## Local verify

```bash
pnpm case:validate
pnpm case:dry-run ops-folder-restructure-ts-lib
```
