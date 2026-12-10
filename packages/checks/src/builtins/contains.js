import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { result } from "../shared/result.js";
import { Check, bindCheck } from "../interfaces/check.js";

export class ContainsCheck extends Check {
  yamlKey = "contains";
  type = "file_contains";

  tryCompile(item) {
    if (!item.contains) return null;
    return {
      type: this.type,
      path: item.contains.file,
      value: item.contains.text,
    };
  }

  async verify(check, context) {
    const path = join(context.workspace, check.path);
    const contains = existsSync(path) && readFileSync(path, "utf8").includes(check.value);
    return result(contains);
  }
}

const bound = bindCheck(new ContainsCheck());
export const type = bound.type;
export const yamlKey = bound.yamlKey;
export const tryCompile = bound.tryCompile;
export const verify = bound.verify;
export const instance = bound.instance;
