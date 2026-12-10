# React / Next frontend cases

Cases live under `cases/js/atomic/frontend/`. Add new ones with `pnpm case:new` (see [AUTHORING.md](./AUTHORING.md)).

## Applicability

| Topic | React case | Next case | Notes |
|---|---|---|---|
| React core widgets | `{slug}-react` | `{slug}-next` | Vanilla |
| UI libs | Scaffold | No | `ecosystem-lib` |
| React Router | Scaffold | Parallel `next-*` cases | |
| Redux/Zustand/Query/… | Scaffold | No | Agent installs packages |
| Real-world widgets | `{slug}-react` | `{slug}-next` | Vanilla |

## Tags

- `vanilla` — no extra packages; dry-run solutions shipped
- `ecosystem-lib` — third-party packages; scaffold only
- `smoke` — CI dry-run subset
- `react-tasks` — from the reference bank

## Check strength

1. `contains` / `exists` — structural contracts
2. `build: true`
3. `test:` — Vitest + Testing Library under `tests/`

See [CHECKS.md](./CHECKS.md).

## Commands

```bash
pnpm case:validate
pnpm --filter @mitii-bench/runner bench --dryRun --tag=smoke
pnpm case:dry-run frontend-counter-state-react
pnpm cases --tag=vanilla --family=frontend
```
