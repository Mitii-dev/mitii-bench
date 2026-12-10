import { compileShellCommand } from "./command.js";
import { Check, bindCheck } from "../interfaces/check.js";
import { runBrowserSteps } from "./browser-page.js";
import { result } from "../shared/result.js";

export class BrowserCheck extends Check {
  yamlKey = "browser";
  type = "browser";

  tryCompile(item) {
    if (!item.browser) return null;
    const opts = item.browser === true ? {} : item.browser;
    if (Array.isArray(opts.steps) && opts.steps.length > 0) {
      if (!opts.entry && !opts.path && !opts.url) {
        throw new Error("browser steps require entry, path, or url");
      }
      return {
        type: this.type,
        label: "browser",
        entry: opts.entry,
        path: opts.path,
        url: opts.url,
        steps: opts.steps,
        timeoutMs: opts.timeoutMs ?? 60000,
        viewport: opts.viewport ?? { width: 1280, height: 800 },
      };
    }
    if (!opts.command) {
      throw new Error("browser check requires command: or steps:");
    }
    return compileShellCommand({
      command: opts.command,
      timeoutMs: opts.timeoutMs ?? 120000,
      label: "browser",
    });
  }

  async verify(check, context) {
    if (!Array.isArray(check.steps) || check.steps.length === 0) {
      return result(false, "browser check has no steps", { status: "error" });
    }
    return runBrowserSteps(check, context.workspace, context);
  }
}

const bound = bindCheck(new BrowserCheck());
export const type = bound.type;
export const yamlKey = bound.yamlKey;
export const tryCompile = bound.tryCompile;
export const verify = bound.verify;
export const instance = bound.instance;
