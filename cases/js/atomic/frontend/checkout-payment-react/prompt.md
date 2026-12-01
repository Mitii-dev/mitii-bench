# Checkout and Payment

Build a complete, interactive checkout experience in `src/App.jsx` using React.

## 1. Cart review

- Display the products, unit prices, quantities, and line totals.
- Allow customers to increase and decrease quantities.
- Allow customers to remove products.
- Do not allow quantities below one or above available inventory.
- Recalculate totals whenever cart quantities change.

## 2. Address and delivery

- Display at least two selectable saved delivery addresses.
- Require an address before checkout.
- Provide Standard and Express delivery options with different prices.
- Include the selected delivery charge in the order total.

## 3. Inventory validation

- Validate every cart item's requested quantity against available stock.
- Display an inventory validation result.
- Prevent checkout when an item is unavailable or exceeds its stock.
- Revalidate inventory when the customer submits the order.

## 4. Discounts, tax, and currency

- Provide a discount-code input.
- Accept `SAVE10` case-insensitively for a 10% discount on the merchandise subtotal.
- Display a useful error for invalid discount codes.
- Calculate tax at 8.25% on the discounted merchandise subtotal plus delivery.
- Support USD, EUR, and INR display currencies.
- Use deterministic conversion rates:
  - USD: 1
  - EUR: 0.92
  - INR: 83.10
- Calculate the order in USD first, then convert the displayed amounts.
- Display merchandise subtotal, discount, delivery, tax, and grand total separately.

## 5. Payment methods

- Display at least two saved payment methods.
- Allow the customer to select a payment method.
- Allow adding a mock card using a label and exactly four numeric last digits.
- Allow removing a saved payment method, but never remove the final available method.
- Keep the selected method valid when another method is removed.

## 6. Authentication challenge

- Require an authentication challenge before starting payment.
- Use a six-digit verification code: `246810`.
- Reject invalid codes and show an error.
- Do not start payment processing until authentication succeeds.

## 7. Asynchronous payment

- Show a Processing state after successful authentication.
- Complete the simulated payment asynchronously after 800 milliseconds.
- A payment using a method ending in `0002` must fail on its first attempt.
- Retrying that payment must succeed.
- Other payment methods succeed on their first attempt.
- Prevent duplicate submissions while payment is processing.
- Clear pending timers when the component unmounts or the processing state changes.

## 8. Retry and failure recovery

- Display a clear failure message when payment fails.
- Provide a Retry Payment action after failure.
- Preserve the cart, address, delivery option, discount, and selected payment method after failure.
- Do not require authentication again for a payment retry.
- Do not create a receipt for failed payments.

## 9. Receipt

- On successful payment, display an order receipt.
- Include a unique order reference, selected delivery address, payment method, and final total.
- Do not create duplicate receipts from repeated clicks.
- Disable further payment submissions after successful completion.

## Required test IDs

Use these exact IDs:

- `checkout-page`
- `cart-review`
- `inventory-status`
- `address-selection`
- `delivery-options`
- `discount-section`
- `currency-selector`
- `order-summary`
- `payment-methods`
- `add-payment-method`
- `authentication-dialog`
- `payment-status`
- `retry-payment`
- `order-receipt`

## Implementation constraints

- Implement the application in `src/App.jsx`.
- Use React state for all interactive behavior.
- Use inline styles; do not create a separate CSS file.
- No backend, external API, real payment processing, or additional dependencies.
- All asynchronous behavior must be deterministic and testable.
