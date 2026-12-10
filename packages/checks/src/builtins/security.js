import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { result } from "../shared/result.js";
import { findSecrets } from "./security/scan-secrets.js";
import { walkFiles } from "./security/walk-files.js";

export const type = "security";
export const yamlKey = "security";

const TEXT_EXT = /\.(js|jsx|ts|tsx|json|env|md|yml|yaml|txt|html|css)$/i;

export function tryCompile(item) {
  if (!item.security) return null;
  const opts = item.security === true ? {} : item.security;
  return {
    type,
    label: "security",
    scanSecrets: opts.scanSecrets ?? true,
    paths: opts.paths ?? ["src"],
  };
}

export async function verify(check, context) {
  return runSecurityCheck(check, context.workspace);
}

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
