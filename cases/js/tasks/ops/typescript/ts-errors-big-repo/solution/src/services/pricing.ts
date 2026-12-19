import { moneyFromDollars, type Money } from "../domain/money.js";

export function priceLabel(amount: number, currency: string): Money {
  return moneyFromDollars(amount, currency);
}

export function listPrice(cents: number, currency: string): Money {
  return { cents, currency };
}
