import { existsSync } from "node:fs";
import { join } from "node:path";
import { result } from "../shared/result.js";
import { Check, bindCheck } from "../interfaces/check.js";

export class ExistsCheck extends Check {
  yamlKey = "exists";
  type = "file_exists";

  tryCompile(item) {
    if (!item.exists) return null;
    return { type: this.type, path: item.exists.file };
  }

  async verify(check, context) {
    return result(existsSync(join(context.workspace, check.path)));
  }
}

const bound = bindCheck(new ExistsCheck());
export const type = bound.type;
export const yamlKey = bound.yamlKey;
export const tryCompile = bound.tryCompile;
export const verify = bound.verify;
export const instance = bound.instance;
