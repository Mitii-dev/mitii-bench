import { compileShellCommand } from "./command.js";
import { Check, bindCheck } from "../interfaces/check.js";

export class TestCheck extends Check {
  yamlKey = "test";
  type = null;

  tryCompile(item) {
    if (!(item.test === true || (item.test && typeof item.test === "object"))) return null;
    const opts = item.test === true ? {} : item.test;
    return compileShellCommand({
      command: opts.command ?? "npm test",
      timeoutMs: opts.timeoutMs ?? 120000,
      env: opts.env,
      label: "test",
    });
  }
}

const bound = bindCheck(new TestCheck());
export const yamlKey = bound.yamlKey;
export const tryCompile = bound.tryCompile;
export const instance = bound.instance;
