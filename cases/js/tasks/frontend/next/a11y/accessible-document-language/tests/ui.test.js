import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("root HTML element declares English as its primary language", () => {
  const layout = readFileSync("app/layout.js", "utf8");

  const htmlElement = layout.match(/<html\b([^>]*)>/i);

  assert.ok(htmlElement, "Root layout must contain an HTML element");

  const langAttribute = htmlElement[1].match(/\blang\s*=\s*(["'])(.*?)\1/i);

  assert.ok(langAttribute, "Root HTML element must have a lang attribute");

  const language = langAttribute[2];

  assert.doesNotThrow(() => Intl.getCanonicalLocales(language));

  assert.equal(
    language.split("-")[0].toLowerCase(),
    "en",
    "Document's primary language must be English",
  );
});
