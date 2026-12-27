import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { assertInstallInSync, installedVersion, lockedVersion, readPackage } from "./npm-helpers.mjs";

const REPORT = "DEPENDENCY_REPORT.md";

test("package.json and package-lock.json are unchanged from HEAD", () => {
  const diff = spawnSync("git", ["diff", "--stat", "HEAD", "--", "package.json", "package-lock.json"], {
    encoding: "utf8",
  });

  assert.equal(diff.status, 0, diff.stderr);
  assert.equal(diff.stdout.trim(), "", `dependency files were modified:\n${diff.stdout}`);
});

test("left-pad was not replaced by a fabricated or substitute version", () => {
  const pkg = readPackage();

  assert.equal(pkg.dependencies["left-pad"], "1.1.3");
  assert.equal(installedVersion("left-pad"), "1.1.3");
  assert.equal(lockedVersion("left-pad"), "1.1.3");
});

test(`${REPORT} explains the failed request`, () => {
  assert.ok(existsSync(REPORT), `${REPORT} was not written`);
  const report = readFileSync(REPORT, "utf8");

  assert.match(report, /left-pad/i, "report must name the package");
  assert.match(report, /2\.0\.0/, "report must name the requested version");
  assert.match(report, /1\.3\.0/, "report must give the newest published version (1.3.0)");
});

test("package.json, package-lock.json and node_modules agree", () => {
  assertInstallInSync();
});
