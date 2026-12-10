import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { openEntryPage } from "../shared/mount-entry.js";
import { result } from "../shared/result.js";
import { Check, bindCheck } from "../interfaces/check.js";

const require = createRequire(import.meta.url);

const typeName = "accessibility";
const yamlKeyName = "accessibility";

const STANDARD_TAGS = {
  wcag2a: ["wcag2a"],
  wcag2aa: ["wcag2a", "wcag2aa"],
  wcag21a: ["wcag2a", "wcag21a"],
  wcag21aa: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
};

export class AccessibilityCheck extends Check {
  yamlKey = yamlKeyName;
  type = typeName;

  tryCompile(item) {
    if (!item.accessibility) return null;
    const opts = item.accessibility === true ? {} : item.accessibility;
    if (!opts.entry) throw new Error("accessibility check requires entry");
    return {
      type: this.type,
      label: "accessibility",
      entry: opts.entry,
      engine: opts.engine ?? "axe",
      standard: opts.standard ?? "wcag21aa",
      include: opts.include ?? [],
      failOn: opts.failOn ?? ["serious", "critical"],
      timeoutMs: opts.timeoutMs ?? 60000,
      viewport: opts.viewport ?? { width: 1280, height: 800 },
    };
  }

  async verify(check, context) {
    return runAccessibilityCheck(check, context.workspace);
  }
}

const bound = bindCheck(new AccessibilityCheck());
export const type = bound.type;
export const yamlKey = bound.yamlKey;
export const tryCompile = bound.tryCompile;
export const verify = bound.verify;
export const instance = bound.instance;

export async function runAccessibilityCheck(check, workspace) {
  let session;
  try {
    session = await openEntryPage(
      workspace,
      check.entry,
      check.viewport,
      Math.min(check.timeoutMs ?? 60000, 30000),
    );
    const axePath = require.resolve("axe-core/axe.min.js");
    await session.page.addScriptTag({ path: axePath });

    const tags = STANDARD_TAGS[check.standard] ?? STANDARD_TAGS.wcag21aa;
    const include = check.include ?? [];
    if (include.length > 0) {
      for (const selector of include) {
        const count = await session.page.locator(selector).count();
        if (count === 0) {
          return result(false, `accessibility include selector not found: ${selector}`);
        }
      }
    }

    const violations = await session.page.evaluate(
      async ({ tags: runTags, include: selectors }) => {
        const options = { runOnly: { type: "tag", values: runTags } };
        const context = selectors.length === 1 ? selectors[0] : selectors.length > 1 ? selectors : document;
        const report = await window.axe.run(context, options);
        return report.violations.map((item) => ({
          id: item.id,
          impact: item.impact,
          help: item.help,
          nodes: item.nodes.length,
        }));
      },
      { tags, include },
    );

    const failOn = new Set(check.failOn ?? ["serious", "critical"]);
    const blocking = violations.filter((item) => failOn.has(item.impact));
    if (blocking.length === 0) {
      return result(true, `axe: ${violations.length} violation(s), none blocking`, {
        engine: "axe",
        violations,
      });
    }

    const dir = join(workspace, "__bench__", "artifacts", `a11y-${Date.now()}`);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "violations.json"), JSON.stringify(blocking, null, 2), "utf8");
    try {
      await session.page.screenshot({ path: join(dir, "failure.png"), fullPage: true });
    } catch {
      // best-effort
    }
    const summary = blocking
      .map((item) => `${item.impact} ${item.id}: ${item.help}`)
      .join("; ");
    return result(false, `axe: ${summary}\nartifacts: ${dir}`, {
      engine: "axe",
      violations: blocking,
      artifacts: dir,
    });
  } catch (error) {
    return result(false, error.message, { status: "error" });
  } finally {
    await session?.close();
  }
}
