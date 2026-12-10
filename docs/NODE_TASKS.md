# Node / Nest backend cases

Layout:

```text
cases/js/atomic/backend/
  node/{topic}/{slug}/
  nest/{topic}/{slug}/
```

Topics: `auth`, `core`, `data`, `graphql`, `http`, `ops`, `queue`, `realtime`, `security`, `streams`.

Add new cases with `pnpm case:new` (see [AUTHORING.md](./AUTHORING.md)):

```bash
pnpm case:new --category=backend --starter=node --topic=http --slug=health-check --yes
pnpm case:new --category=backend --starter=nest-js --topic=auth --slug=roles-guard --yes
```

## Applicability

| Topic | Starter | Notes |
|---|---|---|
| Node core & async | `node` | Vanilla; solutions + `tests/api.test.js`; HTTP where needed |
| Express / Prisma / Socket / … | `node` | `package_deps` + solutions |
| NestJS | `nest-js` | TypeScript solutions + HTTP |
| Real-world backend | `node` | Vanilla or `ecosystem-lib` |

## Check layers

1. `contains` / `exists`
2. `package_deps` when `packages:` is non-empty
3. `test:` — agent-hidden `node --test tests/api.test.js`
4. `http:` — start server and assert payloads

See [CHECKS.md](./CHECKS.md).

## Tags

- `vanilla` / `ecosystem-lib` / `smoke` / `node-tasks`

## Commands

```bash
pnpm case:validate
pnpm cases --family=api --starter=node
pnpm cases --starter=nest-js
pnpm --filter @mitii-bench/runner bench --dryRun --tag=smoke
pnpm case:dry-run backend-http-native-server
```
