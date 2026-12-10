import { compileShellCommand } from "./command.js";
import { DEFAULT_TYPECHECK_COMMAND } from "./typecheck.js";
import { Check, bindCheck } from "../interfaces/check.js";

/**
 * Combined build + typecheck. Expands to two labeled command checks.
 */
export class CompileHealthCheck extends Check {
  yamlKey = "compile";
  type = null;

  tryCompile(item) {
    if (!(item.compile === true || (item.compile && typeof item.compile === "object"))) {
      return null;
    }
    const opts = item.compile === true ? {} : item.compile;
    const wantBuild = opts.build !== false;
    const wantTypecheck = opts.typecheck !== false;
    const checks = [];

    if (wantBuild) {
      checks.push(
        compileShellCommand({
          command: opts.buildCommand ?? opts.command ?? "npm run build",
          timeoutMs: opts.buildTimeoutMs ?? opts.timeoutMs ?? 180000,
          label: "build",
        }),
      );
    }
    if (wantTypecheck) {
      checks.push(
        compileShellCommand({
          command: opts.typecheckCommand ?? DEFAULT_TYPECHECK_COMMAND,
          timeoutMs: opts.typecheckTimeoutMs ?? opts.timeoutMs ?? 120000,
          label: "typecheck",
        }),
      );
    }
    if (checks.length === 0) {
      throw new Error("compile check requires build and/or typecheck");
    }
    return checks;
  }
}

const bound = bindCheck(new CompileHealthCheck());
export const yamlKey = bound.yamlKey;
export const tryCompile = bound.tryCompile;
export const instance = bound.instance;
