export type Money = { cents: number; currency: string };

export function formatMoney(money: Money): string {
  const dollars = (money.cents / 100).toFixed(2);
  return `${money.currency} ${dollars}`;
}

export function addMoney(a: Money, b: Money): Money {
  return { cents: a.cents + b.cents, currency: a.currency };
}

export function moneyFromDollars(dollars: number, currency: string): Money {
  const cents: number = Math.round(dollars * 100);
  return { cents, currency };
}
