import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse as parseYaml } from "yaml";
import { result } from "../shared/result.js";
import { Check, bindCheck } from "../interfaces/check.js";

function normalizeWorkflowTriggers(on) {
  if (!on) return [];
  if (typeof on === "string") return [on];
  if (Array.isArray(on)) return on;
  if (typeof on === "object") return Object.keys(on);
  return [];
}

export class WorkflowCheck extends Check {
  yamlKey = "workflow";
  type = "workflow_yaml_valid";

  tryCompile(item) {
    if (!item.workflow) return null;
    return {
      type: this.type,
      path: item.workflow.path,
      requireJobs: item.workflow.requireJobs ?? [],
      requireTriggers: item.workflow.requireTriggers ?? [],
    };
  }

  async verify(check, context) {
    const path = join(context.workspace, check.path);
    if (!existsSync(path)) return result(false, `workflow file not found: ${check.path}`);
    let parsed;
    try {
      parsed = parseYaml(readFileSync(path, "utf8"));
    } catch (error) {
      return result(false, `invalid YAML: ${error.message}`);
    }
    const jobs = Object.keys(parsed?.jobs ?? {});
    const triggers = normalizeWorkflowTriggers(parsed?.on);
    const missingJobs = (check.requireJobs ?? []).filter((job) => !jobs.includes(job));
    const missingTriggers = (check.requireTriggers ?? []).filter((t) => !triggers.includes(t));
    const passed = missingJobs.length === 0 && missingTriggers.length === 0;
    return result(passed, `jobs=${jobs.join(",")} triggers=${triggers.join(",")}`);
  }
}

const bound = bindCheck(new WorkflowCheck());
export const type = bound.type;
export const yamlKey = bound.yamlKey;
export const tryCompile = bound.tryCompile;
export const verify = bound.verify;
export const instance = bound.instance;
