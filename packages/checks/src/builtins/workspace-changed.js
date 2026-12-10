import { diffSnapshots } from "../shared/snapshot.js";
import { result } from "../shared/result.js";
import { Check, bindCheck } from "../interfaces/check.js";

export class WorkspaceChangedCheck extends Check {
  yamlKey = "workspace_changed";
  type = "workspace_changed";

  tryCompile(item) {
    if (typeof item.workspace_changed !== "boolean") return null;
    if (item.workspace_changed) {
      return { type: "workspace_changed", meta: { sawWorkspace: true } };
    }
    return { type: "workspace_unchanged", meta: { sawWorkspace: true, forceUnchanged: true } };
  }

  async verify(check, context) {
    const changed = diffSnapshots(context.before, context.after);
    return result(changed.length > 0, changed.join(", "));
  }
}

const bound = bindCheck(new WorkspaceChangedCheck());
export const type = bound.type;
export const yamlKey = bound.yamlKey;
export const tryCompile = bound.tryCompile;
export const verify = bound.verify;
export const instance = bound.instance;
