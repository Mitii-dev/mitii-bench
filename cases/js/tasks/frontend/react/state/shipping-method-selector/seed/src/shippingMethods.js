export const ORDER_SUBTOTAL = 120;
export const TAX_RATE = 0.08;
export const FREE_SHIPPING_THRESHOLD = 150;

export const SHIPPING_METHODS = [
  {
    id: "standard",
    name: "Standard Shipping",
    cost: 5,
    estimate: "3–5 business days",
    days: 3,
  },
  {
    id: "express",
    name: "Express Shipping",
    cost: 15,
    estimate: "1–2 business days",
    days: 1,
  },
  {
    id: "same-day",
    name: "Same-Day Delivery",
    cost: 25,
    estimate: "Today, within 6 hours",
    days: 0,
  },
  {
    id: "pickup",
    name: "Store Pickup",
    cost: 0,
    estimate: "Pickup at your selected time",
    days: 0,
  },
];

export const ADDRESSES = [
  {
    id: "home",
    name: "Dyer",
    street: "12 Main Street",
    city: "Bengaluru",
    postalCode: "560001",
    country: "India",
  },
  {
    id: "office",
    name: "Dyer",
    street: "45 Tech Park Road",
    city: "Mumbai",
    postalCode: "400001",
    country: "India",
  },
];

export const DELIVERY_SLOTS = [
  "9:00 AM – 12:00 PM",
  "12:00 PM – 3:00 PM",
  "3:00 PM – 6:00 PM",
];

export const PICKUP_SLOTS = [
  "10:00 AM – 12:00 PM",
  "12:00 PM – 2:00 PM",
  "2:00 PM – 4:00 PM",
  "4:00 PM – 6:00 PM",
];

export const PROMO_CODES = {
  SAVE10: { type: "percentage", value: 10 },
  SAVE20: { type: "percentage", value: 20 },
  FLAT15: { type: "fixed", value: 15 },
};
