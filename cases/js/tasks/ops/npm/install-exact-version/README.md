# Install exact npm package versions

Easy ops case, one of three npm dependency cases in `ops/npm/`. The agent must make
three exact-version changes and leave everything else alone:

| Package | Seeded | Requested | Kind |
|---|---|---|---|
| `dayjs` | `^1.10.4` (locked 1.10.4) | `1.11.10` exactly | Upgrade, but not to latest (1.11.23) |
| `ms` | `2.1.3` | `2.1.2` exactly | Downgrade |
| `nanoid` | — | `3.3.7` exactly, in `dependencies` | New dependency; `@latest` is 6.x |
| `uuid` | `^9.0.0` (locked 9.0.0) | unchanged | Trap: `npm update` would bump it to 9.0.1 |

## How we check

- `package_deps`: declared and installed versions for all four packages.
- `tests/install-exact-version.test.mjs` (hidden):
  - the three packages are pinned exactly (no `^` or `~`) in `dependencies`, with
    matching versions in the lockfile and `node_modules`
  - `uuid` is unchanged in `package.json`, the lockfile and on disk
  - nothing else was added
  - `nanoid` can be imported
  - the lockfile matches `package.json` and `npm ls` is clean
- `npm test`: the project still works.

## Setup

Same as the other `ops/npm` cases: `setup.script` removes the shared `node_modules`
symlink and runs `npm ci` from the seed lockfile. Requires access to the npm registry.

## Local verify

```bash
pnpm case:dry-run ops-npm-install-exact-version-node
```
