# React / Next frontend cases

Layout:

```text
cases/js/atomic/frontend/
  react/{topic}/{slug}/
  next/{topic}/{slug}/
```

Topics: `a11y`, `data`, `ecosystem`, `forms`, `hooks`, `patterns`, `routing`, `state`, `widgets`.

Add new cases with `pnpm case:new` (see [AUTHORING.md](./AUTHORING.md)):

```bash
pnpm case:new --category=frontend --starter=react-js --topic=hooks --slug=use-toggle --yes
pnpm case:new --category=frontend --starter=next-js --topic=routing --slug=search-params --yes
```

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
pnpm cases --family=frontend --starter=react-js
pnpm cases --family=frontend --starter=next-js
pnpm --filter @mitii-bench/runner bench --dryRun --tag=smoke
pnpm case:dry-run frontend-counter-state-react
pnpm cases --tag=vanilla --family=frontend
```
