import { compileUiSteps } from "./ui-check.js";
import { Check, bindCheck } from "../interfaces/check.js";

export class TestIdCheck extends Check {
  yamlKey = "testid";
  type = null;

  tryCompile(item) {
    if (!item.testid) return null;
    return compileUiSteps({
      entry: item.testid.entry,
      testIds: item.testid.ids,
      timeoutMs: item.testid.timeoutMs,
    });
  }
}

const bound = bindCheck(new TestIdCheck());
export const yamlKey = bound.yamlKey;
export const tryCompile = bound.tryCompile;
export const instance = bound.instance;
