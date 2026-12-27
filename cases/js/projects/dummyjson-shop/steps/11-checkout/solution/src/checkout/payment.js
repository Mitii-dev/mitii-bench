export const PAYMENT_SCENARIOS = [
  { value: "success", label: "Payment succeeds" },
  { value: "declined", label: "Card declined" },
  { value: "insufficient-funds", label: "Insufficient funds" },
];

const FAILURES = {
  declined: "Your payment was declined. Choose another payment result and try again.",
  "insufficient-funds": "Payment failed: insufficient funds.",
};

/** Demo payment: no card data is collected, the shopper picks the outcome. */
export function simulatePayment(scenario) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (FAILURES[scenario]) reject(new Error(FAILURES[scenario]));
      else resolve({ paidAt: new Date().toISOString() });
    }, 50);
  });
}
