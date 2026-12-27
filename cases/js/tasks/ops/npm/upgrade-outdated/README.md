# Upgrade outdated npm dependencies

Medium ops case, one of three npm dependency cases in `ops/npm/`. The seed pins every
package exactly at an old version, so a plain `npm update` changes nothing:

| Package | Section | Seeded | Must reach (newest in major) | Trap |
|---|---|---|---|---|
| `dayjs` | dependencies | 1.10.4 | ≥ 1.11.23, < 2 | `2.0.0-alpha` on the `alpha` tag |
| `ms` | dependencies | 2.0.0 | ≥ 2.1.3, < 3 | `3.x` canary / beta tags |
| `uuid` | dependencies | 9.0.0 | ≥ 9.0.1, < 10 | `@latest` is 14.x |
| `nanoid` | devDependencies | 3.1.20 | ≥ 3.3.20, < 4 | `@latest` is 6.x |

The floors were the newest releases at authoring time (Dec 2026). Later releases only
raise what an up-to-date install reaches, so the check stays stable.

## How we check

- `package_deps`: declared and installed versions are inside `[floor, next major)`.
- `tests/upgrade-outdated.test.mjs` (hidden):
  - each package is newer than its seeded version, stays in the same major, and stays
    in the same section
  - `package.json` declares the new version, not just a range that allows it
  - no packages were added or removed
  - the lockfile matches `package.json` (the rule `npm ci` enforces, which catches
    hand edits), `node_modules` matches the lockfile, and `npm ls` is clean
- `npm test`: the project still works on the new versions.

## Setup

The runner links the shared `starters/js/node/node_modules` into every workspace.
`setup.script` removes that symlink and runs `npm ci` from the seed lockfile, so
installs never touch the shared starter. It also removes the starter's Express files.
The agent and the dry-run both need access to the npm registry.

## Local verify

```bash
pnpm case:dry-run ops-npm-upgrade-outdated-node
```
