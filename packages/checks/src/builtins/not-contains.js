import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { result } from "../shared/result.js";
import { Check, bindCheck } from "../interfaces/check.js";

export class NotContainsCheck extends Check {
  yamlKey = "notContains";
  type = "file_not_contains";

  tryCompile(item) {
    if (!item.notContains) return null;
    return {
      type: this.type,
      path: item.notContains.file,
      value: item.notContains.text,
    };
  }

  async verify(check, context) {
    const path = join(context.workspace, check.path);
    const contains = existsSync(path) && readFileSync(path, "utf8").includes(check.value);
    return result(!contains);
  }
}

const bound = bindCheck(new NotContainsCheck());
export const type = bound.type;
export const yamlKey = bound.yamlKey;
export const tryCompile = bound.tryCompile;
export const verify = bound.verify;
export const instance = bound.instance;
