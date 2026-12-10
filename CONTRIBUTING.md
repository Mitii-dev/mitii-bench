# Contributing

## Where cases live

```text
cases/{ecosystem}/tasks/{category}/{slug}/
  README.md      # required — explain the case
  prompt.md      # required — agent prompt
  task.yaml      # starter + checks
  seed/          # optional — starter overlay before agent
  tests/         # optional — hidden automated tests
  solution/      # dry-run known-good implementation
```

| Ecosystem | Folder | Starters |
|---|---|---|
| JavaScript/TS | `cases/js/` | `starters/js/{react-js,next-js,node,…}` |
| Python (later) | `cases/python/` | `starters/python/…` |

See [docs/AUTHORING.md](./docs/AUTHORING.md) and [docs/CHECKS.md](./docs/CHECKS.md).

## Catalog is generated (never committed)

Catalog is built from the live case tree (`task.yaml`, folder layout, README). Output lands in `.generated/catalog/` (gitignored).

```bash
pnpm run:catalog
```

Also runs on `pnpm case:validate` and `pnpm install` (postinstall).

Package version tracks case count in base-100:

| Cases | Version |
|---|---|
| 98 | `0.0.98` |
| 99 | `0.0.99` |
| 100 | `0.1.0` |
| 9999 | `0.99.99` |
| 10000 | `1.0.0` |

## Add a case

```bash
pnpm case:new --yes --ecosystem=js --category=frontend --slug=my-case-react \
  --starter=react-js \
  --prompt='…'
# edit prompt.md + README.md
# add solution/ and tests/
pnpm case:validate
pnpm case:dry-run <id>
```

## Filters

```bash
pnpm cases --ecosystem=js
pnpm cases --family=frontend
pnpm cases --starter=react-js
pnpm cases --tag=smoke
pnpm case:dry-run frontend-accessible-modal-react
```

## Validate locally

```bash
pnpm case:validate
pnpm --filter @mitii-bench/runner bench --dryRun --tag=smoke
```

## Mitii / CI

- Set `MITII_BIN` (or `runner.config.local.json`) — see [docs/RUNNING_MITII.md](./docs/RUNNING_MITII.md)
- PR CI: dry-run only (`.github/workflows/ci.yml`)
- Agent nightly example: `.github/workflows/agent-nightly.example.yml`
- Always `pnpm preflight` before paid agent runs
