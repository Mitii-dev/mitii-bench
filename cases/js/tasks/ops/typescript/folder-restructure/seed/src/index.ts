import { add, greet } from "./greet.js";
import { loadDefaults } from "./defaults.js";
import { formatMoney } from "./money.js";
import { runCli } from "./main.js";

export { add, greet, loadDefaults, formatMoney, runCli };

export function main(): string {
  const defaults = loadDefaults();
  return `${greet("world")} (${add(2, 2)}) ${defaults.service} ${formatMoney({ cents: 199, currency: "USD" })}`;
}
