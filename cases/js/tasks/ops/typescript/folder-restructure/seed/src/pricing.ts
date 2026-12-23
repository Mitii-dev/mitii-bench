import { moneyFromDollars, type Money } from "./money.js";

export function priceLabel(amount: number, currency: string): Money {
  return moneyFromDollars(amount, currency);
}
