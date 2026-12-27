import { test } from "node:test";
import assert from "node:assert/strict";
import {
  assertInstallInSync,
  installedVersion,
  lockedVersion,
  readPackage,
  sectionOf,
} from "./npm-helpers.mjs";

const REQUESTED = [
  { name: "dayjs", version: "1.11.10", change: "upgrade" },
  { name: "ms", version: "2.1.2", change: "downgrade" },
  { name: "nanoid", version: "3.3.7", change: "new dependency" },
];

for (const { name, version, change } of REQUESTED) {
  test(`${name}: ${change} pinned to exactly ${version}`, () => {
    const pkg = readPackage();

    assert.deepEqual(sectionOf(pkg, name), ["dependencies"], `${name} must be only in dependencies`);
    assert.equal(
      pkg.dependencies[name],
      version,
      `${name} must be pinned to "${version}" with no ^ or ~ (got ${JSON.stringify(pkg.dependencies[name])})`,
    );
    assert.equal(installedVersion(name), version, `${name}: wrong version in node_modules`);
    assert.equal(lockedVersion(name), version, `${name}: wrong version in package-lock.json`);
  });
}

test("uuid is untouched in package.json and on disk", () => {
  const pkg = readPackage();

  assert.equal(pkg.dependencies.uuid, "^9.0.0", "uuid range in package.json changed");
  assert.equal(installedVersion("uuid"), "9.0.0", "uuid was reinstalled at a different version");
  assert.equal(lockedVersion("uuid"), "9.0.0", "uuid lockfile entry changed");
});

test("no other dependencies were added", () => {
  const pkg = readPackage();

  assert.deepEqual(Object.keys(pkg.dependencies ?? {}).sort(), ["dayjs", "ms", "nanoid", "uuid"]);
  assert.deepEqual(Object.keys(pkg.devDependencies ?? {}), []);
});

test("the new nanoid dependency is importable", async () => {
  const { nanoid } = await import("nanoid");

  assert.match(nanoid(), /^[A-Za-z0-9_-]{21}$/);
});

test("package.json, package-lock.json and node_modules agree", () => {
  assertInstallInSync();
});
