import test from "node:test";
import assert from "node:assert/strict";
import { compileChecks } from "../src/compile/index.js";
import { Check } from "../src/interfaces/check.js";
import { registerCheckClass, registeredCheckKeys } from "../src/registry.js";
import { verifyCheck } from "../src/verify/index.js";
import { ExistsCheck } from "../src/builtins/exists.js";
import { HttpCheck } from "../src/builtins/http-check.js";
import { DatabaseCheck } from "../src/builtins/database.js";
import { BrowserCheck } from "../src/builtins/browser.js";

test("built-in checks are class implementations", () => {
  assert.equal(new ExistsCheck() instanceof Check, true);
  assert.equal(new HttpCheck() instanceof Check, true);
  assert.equal(new DatabaseCheck() instanceof Check, true);
  assert.equal(new BrowserCheck() instanceof Check, true);
});

test("compiles browser steps and database alias", () => {
  const checks = compileChecks(
    [
      {
        browser: {
          entry: "src/App.jsx",
          steps: [{ expect: { label: "Note" } }],
        },
      },
      {
        database: {
          dbPath: "db.sqlite",
          sql: "SELECT id FROM todos",
          count: 1,
        },
      },
    ],
    { expectWorkspaceChanged: false },
  );
  assert.equal(checks.find((c) => c.type === "browser")?.entry, "src/App.jsx");
  assert.equal(checks.find((c) => c.type === "sqlite_query")?.count, 1);
});

test("registerCheckClass adds a library check", async () => {
  class SampleLibCheck extends Check {
    yamlKey = "samplelib";
    type = "samplelib";

    tryCompile(item) {
      if (!item.samplelib) return null;
      return { type: this.type, label: "samplelib", value: item.samplelib.value };
    }

    async verify(check) {
      return { passed: check.value === "ok", details: String(check.value) };
    }
  }

  registerCheckClass(SampleLibCheck);
  assert.ok(registeredCheckKeys().includes("samplelib"));
  const checks = compileChecks([{ samplelib: { value: "ok" } }], {
    expectWorkspaceChanged: false,
  });
  const compiled = checks.find((c) => c.type === "samplelib");
  assert.ok(compiled);
  const out = await verifyCheck(compiled, { workspace: ".", output: "", agentExitCode: 0 });
  assert.equal(out.passed, true);
});
