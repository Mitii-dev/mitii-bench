import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { openEntryPage } from "../shared/mount-entry.js";
import { result } from "../shared/result.js";
import { captureScreenshot } from "./visual/capture.js";
import { comparePng } from "./visual/compare.js";
import { writeVisualArtifacts } from "./visual/artifacts.js";
import { Check, bindCheck } from "../interfaces/check.js";

export class VisualCheck extends Check {
  yamlKey = "visual";
  type = "visual";

  tryCompile(item) {
    if (!item.visual) return null;
    const opts = item.visual;
    if (!opts.entry) throw new Error("visual check requires entry");
    return {
      type: this.type,
      label: "visual",
      entry: opts.entry,
      baseline: opts.baseline,
      threshold: opts.threshold ?? 0.1,
      maxDiffRatio: opts.maxDiffRatio ?? 0.01,
      fullPage: opts.fullPage ?? true,
      viewport: opts.viewport ?? { width: 1280, height: 800 },
      timeoutMs: opts.timeoutMs ?? 60000,
    };
  }

  async verify(check, context) {
    return runVisualCheck(check, context.workspace);
  }
}

const bound = bindCheck(new VisualCheck());
export const type = bound.type;
export const yamlKey = bound.yamlKey;
export const tryCompile = bound.tryCompile;
export const verify = bound.verify;
export const instance = bound.instance;

export async function runVisualCheck(check, workspace) {
  let session;
  try {
    session = await openEntryPage(
      workspace,
      check.entry,
      check.viewport,
      Math.min(check.timeoutMs ?? 60000, 30000),
    );
    const actual = await captureScreenshot(session.page, { fullPage: check.fullPage });

    if (!check.baseline) {
      const dir = writeVisualArtifacts(workspace, { "actual.png": actual });
      return result(true, `visual captured: ${dir}`, { artifacts: dir });
    }

    const baselinePath = join(workspace, check.baseline);
    if (!existsSync(baselinePath)) {
      const dir = writeVisualArtifacts(workspace, { "actual.png": actual });
      return result(false, `visual baseline not found: ${check.baseline}\nartifacts: ${dir}`, {
        artifacts: dir,
      });
    }

    const comparison = comparePng(actual, readFileSync(baselinePath), check.threshold);
    if (!comparison.matched || comparison.diffRatio > check.maxDiffRatio) {
      const dir = writeVisualArtifacts(workspace, {
        "actual.png": actual,
        "diff.png": comparison.diff,
        "result.json": JSON.stringify(comparison, null, 2),
      });
      const reason = comparison.reason ?? `diff ratio ${comparison.diffRatio.toFixed(4)}`;
      return result(false, `visual mismatch: ${reason}\nartifacts: ${dir}`, { artifacts: dir });
    }

    return result(true, `visual match, diff ratio ${comparison.diffRatio.toFixed(4)}`);
  } catch (error) {
    return result(false, error.message, { status: "error" });
  } finally {
    await session?.close();
  }
}
