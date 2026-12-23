import type { Health } from "./api.js";
import { loadDefaults } from "./defaults.js";

export function health(): Health {
  const defaults = loadDefaults();
  return { ok: true, service: defaults.service, version: defaults.version };
}
