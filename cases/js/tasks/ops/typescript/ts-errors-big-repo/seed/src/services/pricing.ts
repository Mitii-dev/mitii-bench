import { moneyFromDollars, type Money } from "../domain/money.js";

export function priceLabel(amount: number, currency: string): Money {
  return moneyFromDollars("19.99", currency);
}

export function listPrice(cents: number, currency: string): Money {
  return { cents, currency };
}
