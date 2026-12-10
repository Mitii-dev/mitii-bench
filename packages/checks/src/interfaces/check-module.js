import { Check, assertCheckInstance } from "./check.js";

/**
 * Contract for a check module.
 *
 * yamlKey: author-facing YAML key
 * type: internal verifier key, required when the module owns verification
 * tryCompile(item): compiled check, list of checks, or null
 * verify(check, context): { passed, details, status?, ... }
 *
 * Class instances that extend Check are also accepted.
 */
export function assertCheckModule(mod, name = "check") {
  if (mod instanceof Check) return assertCheckInstance(mod, name);
  if (!mod || typeof mod !== "object") {
    throw new Error(`${name} must export a check module`);
  }
  if (typeof mod.yamlKey !== "string" || mod.yamlKey.length === 0) {
    throw new Error(`${name} must export yamlKey`);
  }
  if (typeof mod.tryCompile !== "function") {
    throw new Error(`${name} must export tryCompile(item)`);
  }
  if (mod.type != null && typeof mod.verify !== "function") {
    throw new Error(`${name} must export verify(check, context)`);
  }
  return true;
}
