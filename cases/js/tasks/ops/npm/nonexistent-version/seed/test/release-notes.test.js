import { test } from "node:test";
import assert from "node:assert/strict";
import { formatEntry } from "../src/index.js";

test("formats a numbered changelog entry", () => {
  const entry = { date: "2026-03-04", title: "Fix login", durationMs: 2 * 60 * 60 * 1000 };

  assert.equal(formatEntry(7, entry), "#007  2026-03-04  Fix login (2 hours)");
});

test("pads up to three digits", () => {
  const entry = { date: "2026-03-04", title: "Release", durationMs: 60 * 1000 };

  assert.equal(formatEntry(123, entry), "#123  2026-03-04  Release (1 minute)");
});
