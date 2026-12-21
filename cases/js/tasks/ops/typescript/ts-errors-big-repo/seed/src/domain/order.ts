export type OrderStatus = "open" | "paid" | "shipped";

export type Order = {
  id: string;
  customerId: string;
  totalCents: number;
  status: OrderStatus;
};
