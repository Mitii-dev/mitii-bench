import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export function writeVisualArtifacts(workspace, files) {
  const dir = join(workspace, "__bench__", "artifacts", `visual-${Date.now()}`);
  mkdirSync(dir, { recursive: true });
  for (const [name, contents] of Object.entries(files)) {
    if (contents == null) continue;
    writeFileSync(join(dir, name), contents);
  }
  return dir;
}
