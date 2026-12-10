import { Check, bindCheck, assertCheckInstance } from "./interfaces/check.js";
import { registerCheck } from "./verify/index.js";

const registered = [];

/**
 * Register a check class or instance for a later library integration.
 * Call this before compileChecks() so the YAML key can be recognized.
 *
 * @param {typeof Check | Check} CheckClassOrInstance
 */
export function registerCheckClass(CheckClassOrInstance) {
  const instance =
    typeof CheckClassOrInstance === "function"
      ? new CheckClassOrInstance()
      : CheckClassOrInstance;
  assertCheckInstance(instance, instance?.constructor?.name ?? "check");
  const mod = bindCheck(instance);
  registered.push(mod);
  if (instance.type) {
    registerCheck(instance.type, mod.verify);
  }
  return instance;
}

export function registeredCompilers() {
  return registered;
}

export function registeredCheckKeys() {
  return registered.map((mod) => mod.yamlKey);
}
