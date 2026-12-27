import { test } from "node:test";
import assert from "node:assert/strict";
import { nanoid } from "nanoid";
import { createEntry, formatEntry, isEntryId } from "../src/index.js";

test("creates an entry with a uuid, parsed duration and formatted date", () => {
  const entry = createEntry("Ship release notes", "90m", "2026-03-04");

  assert.equal(isEntryId(entry.id), true);
  assert.equal(entry.durationMs, 90 * 60 * 1000);
  assert.equal(entry.date, "2026-03-04");
});

test("formats an entry for the changelog", () => {
  const entry = { date: "2026-03-04", title: "Fix login", durationMs: 2 * 60 * 60 * 1000 };

  assert.equal(formatEntry(entry), "2026-03-04  Fix login (2 hours)");
});

test("generates unique fixture ids", () => {
  const ids = new Set(Array.from({ length: 50 }, () => nanoid()));

  assert.equal(ids.size, 50);
});
