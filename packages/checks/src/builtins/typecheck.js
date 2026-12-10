import { compileShellCommand } from "./command.js";
import { Check, bindCheck } from "../interfaces/check.js";

const DEFAULT_COMMAND = "npx tsc --noEmit -p tsconfig.json";

export class TypecheckCheck extends Check {
  yamlKey = "typecheck";
  type = null;

  tryCompile(item) {
    if (!(item.typecheck === true || (item.typecheck && typeof item.typecheck === "object"))) {
      return null;
    }
    const opts = item.typecheck === true ? {} : item.typecheck;
    return compileShellCommand({
      command: opts.command ?? DEFAULT_COMMAND,
      timeoutMs: opts.timeoutMs ?? 120000,
      label: "typecheck",
    });
  }
}

const bound = bindCheck(new TypecheckCheck());
export const yamlKey = bound.yamlKey;
export const tryCompile = bound.tryCompile;
export const instance = bound.instance;
export { DEFAULT_COMMAND as DEFAULT_TYPECHECK_COMMAND };
