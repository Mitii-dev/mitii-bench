import type { Health } from "../types/api.js";
import { loadDefaults } from "../config/defaults.js";

export function health(): Health {
  const defaults = loadDefaults();
  return { ok: true, service: defaults.service, version: defaults.version };
}
