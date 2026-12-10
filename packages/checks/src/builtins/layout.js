import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { openEntryPage } from "../shared/mount-entry.js";
import { result } from "../shared/result.js";
import { Check, bindCheck } from "../interfaces/check.js";

const typeName = "layout";
const yamlKeyName = "layout";

const DEFAULT_VIEWPORTS = [
  { name: "desktop", width: 1280, height: 800 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "mobile", width: 390, height: 844 },
];

export class LayoutCheck extends Check {
  yamlKey = yamlKeyName;
  type = typeName;

  tryCompile(item) {
    if (!item.layout) return null;
    const opts = item.layout === true ? {} : item.layout;
    if (!opts.entry) throw new Error("layout check requires entry");
    return {
      type: this.type,
      label: "layout",
      entry: opts.entry,
      viewports: opts.viewports?.length ? opts.viewports : DEFAULT_VIEWPORTS,
      assertions: opts.assertions?.length ? opts.assertions : [{ noHorizontalOverflow: true }],
      timeoutMs: opts.timeoutMs ?? 60000,
    };
  }

  async verify(check, context) {
    return runLayoutCheck(check, context.workspace);
  }
}

const bound = bindCheck(new LayoutCheck());
export const type = bound.type;
export const yamlKey = bound.yamlKey;
export const tryCompile = bound.tryCompile;
export const verify = bound.verify;
export const instance = bound.instance;

export async function runLayoutCheck(check, workspace) {
  const failures = [];
  for (const viewport of check.viewports ?? DEFAULT_VIEWPORTS) {
    let session;
    try {
      session = await openEntryPage(
        workspace,
        check.entry,
        { width: viewport.width, height: viewport.height },
        Math.min(check.timeoutMs ?? 60000, 30000),
      );
      for (const assertion of check.assertions ?? []) {
        if (assertion.noHorizontalOverflow) {
          const overflow = await session.page.evaluate(() => {
            const doc = document.documentElement;
            return {
              scrollWidth: doc.scrollWidth,
              clientWidth: doc.clientWidth,
            };
          });
          if (overflow.scrollWidth > overflow.clientWidth + 1) {
            failures.push(
              `${viewport.name ?? `${viewport.width}x${viewport.height}`}: horizontal overflow ${overflow.scrollWidth} > ${overflow.clientWidth}`,
            );
            const dir = join(workspace, "__bench__", "artifacts", `layout-${Date.now()}`);
            mkdirSync(dir, { recursive: true });
            writeFileSync(join(dir, "overflow.json"), JSON.stringify({ viewport, overflow }, null, 2), "utf8");
            try {
              await session.page.screenshot({ path: join(dir, "failure.png"), fullPage: true });
            } catch {
              // best-effort
            }
          }
        }
      }
    } catch (error) {
      return result(false, error.message, { status: "error" });
    } finally {
      await session?.close();
    }
  }

  if (failures.length > 0) return result(false, failures.join("; "));
  return result(true, `layout ok across ${(check.viewports ?? DEFAULT_VIEWPORTS).length} viewport(s)`);
}
