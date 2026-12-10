import { runUiCheck, _testOnly_generateUiTestSource, _testOnly_toRelativeImport } from "./ui.js";
import { Check, bindCheck } from "../interfaces/check.js";

export function compileUiSteps(ui) {
  const steps = [...(ui.steps ?? [])];
  for (const id of ui.testIds ?? []) {
    steps.push({ expect: { testId: id } });
  }
  if (steps.length === 0) {
    throw new Error("ui check requires steps or testIds");
  }
  return {
    type: "ui",
    entry: ui.entry,
    steps,
    timeoutMs: ui.timeoutMs ?? 60000,
    engine: ui.engine ?? "jsdom",
    viewport: ui.viewport ?? { width: 1280, height: 800 },
    label: "ui",
  };
}

export class UiCheck extends Check {
  yamlKey = "ui";
  type = "ui";

  tryCompile(item) {
    if (!item.ui) return null;
    return compileUiSteps(item.ui);
  }

  async verify(check, context) {
    if (check.engine === "playwright") {
      const { runPlaywrightUiCheck } = await import("./ui-playwright.js");
      return runPlaywrightUiCheck(check, context.workspace);
    }
    return runUiCheck(check, context.workspace);
  }
}

const bound = bindCheck(new UiCheck());
export const type = bound.type;
export const yamlKey = bound.yamlKey;
export const tryCompile = bound.tryCompile;
export const verify = bound.verify;
export const instance = bound.instance;

export { _testOnly_generateUiTestSource, _testOnly_toRelativeImport, runUiCheck };
