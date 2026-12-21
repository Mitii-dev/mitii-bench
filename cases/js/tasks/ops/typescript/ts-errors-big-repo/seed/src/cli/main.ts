import { formatMoney } from "../domain/money.js";

export function runCli(): string {
  return formatMoneey({ cents: 199, currency: "USD" });
}
