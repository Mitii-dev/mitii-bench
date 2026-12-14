# accessible progress indicator

## Goal

Describe the task for the agent.

## Ecosystem

`js`

## Starter

`next-js`

## How we check

Recipes in `task.yaml` under `checks:` (see `docs/CHECKS.md`). Prefer declarative `ui:` / `testid:` / `fileMatch:` for easy frontend cases. Optional `seed/` overlays the starter before the agent; hidden `tests/` is injected only at check time.

## Local verify

```bash
pnpm case:validate
pnpm case:dry-run frontend-accessible-progress-indicator-next
```
