import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";

const outDir = mkdtempSync(join(tmpdir(), "restructure-out-"));
const tsc = spawnSync(
  "./node_modules/.bin/tsc",
  ["-p", "tsconfig.json", "--noEmit", "false", "--outDir", outDir, "--rootDir", "src"],
  { encoding: "utf8" },
);

if (tsc.status !== 0) {
  throw new Error(`tsc emit failed:\n${tsc.stdout}\n${tsc.stderr}`);
}

const entry = await import(pathToFileURL(join(outDir, "index.js")).href);
const money = await import(pathToFileURL(join(outDir, "domain/money.js")).href);
const strings = await import(pathToFileURL(join(outDir, "utils/strings.js")).href);
const handlers = await import(pathToFileURL(join(outDir, "http/handlers.js")).href);
const catalog = await import(pathToFileURL(join(outDir, "services/catalog.js")).href);

test.after(() => {
  rmSync(outDir, { recursive: true, force: true });
});

test("package entry still greets and adds", () => {
  assert.equal(entry.greet("world"), "Hello, world");
  assert.equal(entry.add(2, 2), 4);
  assert.match(entry.main(), /Hello, world/);
});

test("money helpers keep runtime behavior", () => {
  assert.deepEqual(money.moneyFromDollars(1.99, "USD"), { cents: 199, currency: "USD" });
  assert.equal(entry.formatMoney({ cents: 199, currency: "USD" }), "USD 1.99");
});

test("moved helpers and handlers still work", () => {
  assert.equal(strings.slugify("Blue Widget"), "blue-widget");
  assert.deepEqual(handlers.health(), { ok: true, service: "inventory", version: "1.0.0" });
  assert.equal(
    catalog.productTitle({ id: "1", name: "Bolt", priceCents: 50, tags: [] }),
    "Bolt",
  );
});
