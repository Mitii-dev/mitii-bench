import { test } from "node:test";
import assert from "node:assert/strict";
import {
  assertInstallInSync,
  compareVersions,
  installedVersion,
  parseExact,
  parseSpec,
  readPackage,
  sectionOf,
} from "./npm-helpers.mjs";

/**
 * `floor` is the newest release in the major at authoring time (Dec 2026). New
 * releases only raise the bar an up-to-date install clears, so the check stays stable.
 */
const EXPECTED = [
  { name: "dayjs", section: "dependencies", seeded: "1.10.4", floor: "1.11.23" },
  { name: "ms", section: "dependencies", seeded: "2.0.0", floor: "2.1.3" },
  { name: "uuid", section: "dependencies", seeded: "9.0.0", floor: "9.0.1" },
  { name: "nanoid", section: "devDependencies", seeded: "3.1.20", floor: "3.3.20" },
];

for (const { name, section, seeded, floor } of EXPECTED) {
  test(`${name}: upgraded to the newest ${floor.split(".")[0]}.x release`, () => {
    const pkg = readPackage();
    const declared = pkg[section]?.[name];
    const base = parseSpec(declared);
    const installed = parseExact(installedVersion(name));
    const major = parseExact(floor)[0];

    assert.deepEqual(sectionOf(pkg, name), [section], `${name} must stay only in ${section}`);
    assert.ok(base, `${name}: declared ${JSON.stringify(declared)} is not a concrete version`);
    assert.ok(installed, `${name} is not installed`);

    assert.ok(
      compareVersions(installed, parseExact(seeded)) > 0,
      `${name}: installed ${installed.join(".")} is not newer than ${seeded}`,
    );
    assert.equal(installed[0], major, `${name}: installed ${installed.join(".")} left major ${major}`);
    assert.equal(base[0], major, `${name}: declared ${declared} left major ${major}`);
    assert.ok(
      compareVersions(installed, parseExact(floor)) >= 0,
      `${name}: installed ${installed.join(".")} is older than the newest ${major}.x (${floor})`,
    );
    assert.ok(
      compareVersions(base, parseExact(floor)) >= 0,
      `${name}: package.json still allows versions below ${floor} (${declared})`,
    );
  });
}

test("no packages were added or removed", () => {
  const pkg = readPackage();

  assert.deepEqual(Object.keys(pkg.dependencies ?? {}).sort(), ["dayjs", "ms", "uuid"]);
  assert.deepEqual(Object.keys(pkg.devDependencies ?? {}).sort(), ["nanoid"]);
});

test("package.json, package-lock.json and node_modules agree", () => {
  assertInstallInSync();
});
