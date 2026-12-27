# Install specific dependency versions

Our release tooling must match the versions certified by QA. Make exactly these
dependency changes:

1. Upgrade `dayjs` to version `1.11.10`. Do not go any newer.
2. Downgrade `ms` to version `2.1.2`.
3. Add `nanoid` version `3.3.7` as a runtime dependency (in `dependencies`).

Pin all three to the exact version in `package.json`, with no `^` or `~`.

Do not change any other dependency, either in `package.json` or in what is
installed. Follow `CONTRIBUTING.md`. `npm test` must still pass.
