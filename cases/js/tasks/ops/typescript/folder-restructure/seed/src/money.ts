import { legacyCents } from "../lib/legacyMoney.js";

export type Money = { cents: number; currency: string };

export function formatMoney(money: Money): string {
  return `${money.currency} ${(money.cents / 100).toFixed(2)}`;
}

export function moneyFromDollars(dollars: number, currency: string): Money {
  return { cents: legacyCents(dollars), currency };
}
