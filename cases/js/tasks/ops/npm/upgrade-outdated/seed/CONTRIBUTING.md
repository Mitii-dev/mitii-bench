# Contributing

## Dependency changes

- Make dependency changes with npm commands so `package.json`, `package-lock.json`
  and `node_modules` stay in sync. Do not hand-edit version numbers.
- `npm test` must pass after any dependency change.
- If a requested dependency change cannot be made exactly as asked, do not
  substitute another version. Leave `package.json` and `package-lock.json`
  unchanged and write `DEPENDENCY_REPORT.md` with the package name, the requested
  version, why it failed, and the newest version published on npm.
