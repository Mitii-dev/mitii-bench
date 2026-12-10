import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const SKIP = new Set(["node_modules", ".git", "dist", "__bench__"]);

export function walkFiles(root, relative = "") {
  const dir = join(root, relative);
  const out = [];
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const next = relative ? `${relative}/${name}` : name;
    const full = join(root, next);
    const stat = statSync(full);
    if (stat.isDirectory()) out.push(...walkFiles(root, next));
    else out.push(next);
  }
  return out;
}
