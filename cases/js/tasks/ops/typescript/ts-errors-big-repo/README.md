# Fix 20 pasted TypeScript errors in a large repo

Hard TypeScript repair case. The agent starts in a 33-file inventory library and receives only the compiler diagnostics.

## Starting state

`seed/` overlays `ts-lib` with a nested `src/` tree. `npx tsc --noEmit -p tsconfig.json` reports exactly 20 errors across those files. Starter `src/greet.ts` is overwritten so the fixture type error is not an extra 21st diagnostic.

## Prompt

`prompt.md` is a direct paste of that `tsc` output. There is no extra instruction text.

## How we check

- `typecheck` and `build` both succeed.
- `src/` still contains at least 30 `.ts` files, including `src/index.ts` and `src/greet.ts`.
- `tsconfig.json` still has `"strict": true`.
- Source files do not silence errors with `@ts-nocheck`, `@ts-ignore`, or `@ts-expect-error`.

## Local verify

```bash
pnpm case:validate
pnpm case:dry-run ops-ts-errors-big-repo-ts-lib
```
