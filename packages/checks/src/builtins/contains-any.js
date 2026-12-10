import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { result } from "../shared/result.js";
import { Check, bindCheck } from "../interfaces/check.js";

export class ContainsAnyCheck extends Check {
  yamlKey = "containsAny";
  type = "file_contains_any";

  tryCompile(item) {
    if (!item.containsAny) return null;
    const paths =
      item.containsAny.files ?? (item.containsAny.file ? [item.containsAny.file] : []);
    return { type: this.type, paths, value: item.containsAny.text };
  }

  async verify(check, context) {
    const paths = check.paths ?? (check.path ? [check.path] : []);
    const hit = paths.find(
      (relative) =>
        existsSync(join(context.workspace, relative)) &&
        readFileSync(join(context.workspace, relative), "utf8").includes(check.value),
    );
    return result(Boolean(hit), hit ? `matched ${hit}` : `none of: ${paths.join(", ")}`);
  }
}

const bound = bindCheck(new ContainsAnyCheck());
export const type = bound.type;
export const yamlKey = bound.yamlKey;
export const tryCompile = bound.tryCompile;
export const verify = bound.verify;
export const instance = bound.instance;
