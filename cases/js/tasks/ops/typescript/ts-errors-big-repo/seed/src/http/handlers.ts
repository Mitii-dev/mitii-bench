import type { Health } from "../types/api.js";

export function health(): Health {
  return { ok: true };
}
