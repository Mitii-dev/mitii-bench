import test from "node:test";
import assert from "node:assert/strict";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
import { normalizeStarterId } from "@mitii-bench/schema";
import { discoverTasks, parseTaskRef } from "../src/loader.js";
import { resolveChangedCases } from "../../../scripts/pr-eval-cases.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");

test("normalizeStarterId strips base- prefix", () => {
  assert.equal(normalizeStarterId("base-react-js"), "react-js");
  assert.equal(normalizeStarterId("react-js"), "react-js");
  assert.equal(normalizeStarterId("base-node"), "node");
});

test("parseTaskRef returns id", () => {
  assert.deepEqual(parseTaskRef("frontend-accessible-modal-react"), {
    id: "frontend-accessible-modal-react",
    starter: null,
  });
});

test("cases root exists", () => {
  assert.ok(existsSync(join(root, "cases")), "expected cases/");
});

test("discoverTasks skips cases/legacy/", () => {
  const tasks = discoverTasks(root);
  assert.ok(tasks.length > 0, "expected active tasks");
  for (const t of tasks) {
    assert.ok(
      !t.relativeDir.replaceAll("\\", "/").startsWith("cases/legacy/"),
      `unexpected legacy task: ${t.relativeDir}`,
    );
  }
});

test("resolveChangedCases skips cases/legacy/", () => {
  const result = resolveChangedCases(root, [
    "cases/legacy/js/tasks/frontend/next/widgets/star-rating/task.yaml",
    "cases/js/tasks/fullstack/todo-board/prompt.md",
  ]);
  assert.deepEqual(
    result.cases.map((c) => c.id),
    ["fullstack-todo-board"],
  );
});
