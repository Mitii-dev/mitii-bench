import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";

test("root HTML element declares English as its primary language", () => {
  const html = readFileSync("index.html", "utf8");
  const { document } = new JSDOM(html).window;

  const language = document.documentElement.getAttribute("lang");

  assert.ok(language, "Root HTML element must have a lang attribute");
  assert.doesNotThrow(() => Intl.getCanonicalLocales(language));
  assert.equal(
    language.split("-")[0].toLowerCase(),
    "en",
    "Document's primary language must be English",
  );
});
