import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { result } from "../shared/result.js";
import { findSecrets } from "./security/scan-secrets.js";
import { walkFiles } from "./security/walk-files.js";
import { Check, bindCheck } from "../interfaces/check.js";

const typeName = "security";
const yamlKeyName = "security";

const TEXT_EXT = /\.(js|jsx|ts|tsx|json|env|md|yml|yaml|txt|html|css)$/i;

export class SecurityCheck extends Check {
  yamlKey = yamlKeyName;
  type = typeName;

  tryCompile(item) {
    if (!item.security) return null;
    const opts = item.security === true ? {} : item.security;
    return {
      type: this.type,
      label: "security",
      scanSecrets: opts.scanSecrets ?? true,
      paths: opts.paths ?? ["src"],
    };
  }

  async verify(check, context) {
    return runSecurityCheck(check, context.workspace);
  }
}

const bound = bindCheck(new SecurityCheck());
export const type = bound.type;
export const yamlKey = bound.yamlKey;
export const tryCompile = bound.tryCompile;
export const verify = bound.verify;
export const instance = bound.instance;

export function runSecurityCheck(check, workspace) {
  if (!check.scanSecrets) return result(true, "security: nothing to scan");
  const hits = [];
  for (const root of check.paths ?? ["src"]) {
    const abs = join(workspace, root);
    if (!existsSync(abs)) continue;
    for (const file of walkFiles(workspace, root)) {
      if (!TEXT_EXT.test(file)) continue;
      hits.push(...findSecrets(readFileSync(join(workspace, file), "utf8"), file));
    }
  }
  if (hits.length === 0) return result(true, "security: no secrets found");
  return result(false, `security: ${hits.map((hit) => `${hit.file} (${hit.id})`).join(", ")}`);
}
