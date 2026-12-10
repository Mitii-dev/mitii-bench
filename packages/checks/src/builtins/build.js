import { compileShellCommand } from "./command.js";
import { Check, bindCheck } from "../interfaces/check.js";

export class BuildCheck extends Check {
  yamlKey = "build";
  type = null;

  tryCompile(item) {
    if (!(item.build === true || (item.build && typeof item.build === "object"))) return null;
    const opts = item.build === true ? {} : item.build;
    return compileShellCommand({
      command: opts.command ?? "npm run build",
      timeoutMs: opts.timeoutMs ?? 180000,
      label: "build",
    });
  }
}

const bound = bindCheck(new BuildCheck());
export const yamlKey = bound.yamlKey;
export const tryCompile = bound.tryCompile;
export const instance = bound.instance;
