import test from "node:test";
import assert from "node:assert/strict";
import { caseCountFromVersion, versionFromCaseCount } from "../src/version.js";
import { pathMeta } from "../src/catalog.js";

test("versionFromCaseCount uses base-100 segments", () => {
  assert.equal(versionFromCaseCount(0), "0.0.0");
  assert.equal(versionFromCaseCount(98), "0.0.98");
  assert.equal(versionFromCaseCount(99), "0.0.99");
  assert.equal(versionFromCaseCount(100), "0.1.0");
  assert.equal(versionFromCaseCount(101), "0.1.1");
  assert.equal(versionFromCaseCount(273), "0.2.73");
  assert.equal(versionFromCaseCount(9999), "0.99.99");
  assert.equal(versionFromCaseCount(10000), "1.0.0");
  assert.equal(versionFromCaseCount(10001), "1.0.1");
});

test("caseCountFromVersion round-trips", () => {
  for (const n of [0, 98, 99, 100, 273, 9999, 10000, 12345]) {
    assert.equal(caseCountFromVersion(versionFromCaseCount(n)), n);
  }
});

test("pathMeta reads framework/topic from tasks layout", () => {
  assert.deepEqual(
    pathMeta("cases/js/tasks/frontend/react/forms/login-form"),
    {
      categoryFolder: "frontend",
      framework: "react",
      topic: "forms",
      slug: "login-form",
    },
  );
  assert.deepEqual(pathMeta("cases/js/tasks/backend/node/http/http-native-server").framework, "node");
});
