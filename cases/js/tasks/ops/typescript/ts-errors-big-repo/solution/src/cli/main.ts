import { formatMoney } from "../domain/money.js";

export function runCli(): string {
  return formatMoney({ cents: 199, currency: "USD" });
}
