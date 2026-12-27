# Upgrade outdated dependencies

`npm outdated` shows that every package in this project is behind, and some of the
old versions have published security advisories.

Upgrade every package in `dependencies` and `devDependencies` to the newest version
published within its **current major version**. Do not move any package to a new
major version: those releases contain breaking changes we have not planned for.

- `package.json` must declare the new version (for example `^1.4.2` or `1.4.2`), not
  just a range that happens to allow it.
- Keep each package in the section it is in now. Do not add or remove packages.
- Follow `CONTRIBUTING.md`.
- `npm test` must still pass.
