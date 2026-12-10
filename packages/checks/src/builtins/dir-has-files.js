import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { result } from "../shared/result.js";
import { Check, bindCheck } from "../interfaces/check.js";

export class DirHasFilesCheck extends Check {
  yamlKey = "dirHasFiles";
  type = "dir_has_files";

  tryCompile(item) {
    if (!item.dirHasFiles) return null;
    return {
      type: this.type,
      path: item.dirHasFiles.path,
      minimum: item.dirHasFiles.minimum ?? 1,
    };
  }

  async verify(check, context) {
    const path = join(context.workspace, check.path);
    const count = existsSync(path)
      ? readdirSync(path).filter((entry) => statSync(join(path, entry)).isFile()).length
      : 0;
    return result(count >= (check.minimum ?? 1), `${count} files`);
  }
}

const bound = bindCheck(new DirHasFilesCheck());
export const type = bound.type;
export const yamlKey = bound.yamlKey;
export const tryCompile = bound.tryCompile;
export const verify = bound.verify;
export const instance = bound.instance;
