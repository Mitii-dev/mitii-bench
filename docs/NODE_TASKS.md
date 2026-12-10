# Node backend cases

Cases live under `cases/js/atomic/backend/`. Add new ones with `pnpm case:new` (see [AUTHORING.md](./AUTHORING.md)).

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
pnpm --filter @mitii-bench/runner bench --dryRun --tag=smoke
pnpm case:dry-run backend-http-native-server
```
