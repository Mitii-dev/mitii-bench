import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

export const SECTIONS = ["dependencies", "devDependencies", "optionalDependencies", "peerDependencies"];

export function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

export function readPackage() {
  return readJson("package.json");
}

export function readLock() {
  return readJson("package-lock.json");
}

export function installedVersion(name) {
  const path = `node_modules/${name}/package.json`;
  return existsSync(path) ? readJson(path).version : null;
}

export function lockedVersion(name) {
  return readLock().packages?.[`node_modules/${name}`]?.version ?? null;
}

/** "1.2.3" → [1, 2, 3]; anything else (ranges, tags, prereleases) → null. */
export function parseExact(version) {
  const match = String(version ?? "").match(/^(\d+)\.(\d+)\.(\d+)$/);
  return match ? match.slice(1).map(Number) : null;
}

/** Base version of a concrete npm spec: "1.2.3", "^1.2.3" or "~1.2.3". */
export function parseSpec(spec) {
  const match = String(spec ?? "").trim().match(/^[~^]?(\d+\.\d+\.\d+)$/);
  return match ? parseExact(match[1]) : null;
}

export function compareVersions(a, b) {
  for (let index = 0; index < 3; index += 1) {
    if (a[index] !== b[index]) return a[index] - b[index];
  }
  return 0;
}

export function sectionOf(pkg, name) {
  return SECTIONS.filter((section) => pkg[section] && name in pkg[section]);
}

export function allDependencyNames(pkg) {
  return SECTIONS.flatMap((section) => Object.keys(pkg[section] ?? {}));
}

/** Same rules `npm ci` enforces, plus node_modules matching the lockfile. */
export function assertInstallInSync() {
  const pkg = readPackage();
  const lock = readLock();
  const root = lock.packages?.[""] ?? {};

  for (const section of ["dependencies", "devDependencies", "optionalDependencies"]) {
    assert.deepEqual(
      root[section] ?? {},
      pkg[section] ?? {},
      `package-lock.json "${section}" is out of sync with package.json (was it hand-edited?)`,
    );
  }

  for (const name of allDependencyNames(pkg)) {
    const locked = lockedVersion(name);
    const installed = installedVersion(name);
    assert.ok(locked, `${name} is missing from package-lock.json`);
    assert.ok(installed, `${name} is not installed in node_modules`);
    assert.equal(installed, locked, `${name}: node_modules has ${installed}, lockfile has ${locked}`);
  }

  const ls = spawnSync("npm", ["ls", "--depth=0", "--json"], {
    encoding: "utf8",
    shell: process.platform === "win32",
    env: { ...process.env, npm_config_loglevel: "error" },
  });
  const problems = (() => {
    try {
      return JSON.parse(ls.stdout).problems ?? [];
    } catch {
      return [ls.stdout, ls.stderr].filter(Boolean);
    }
  })();
  assert.equal(ls.status, 0, `npm ls reported problems:\n${problems.join("\n")}`);
}
