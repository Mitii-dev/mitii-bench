Implement a Shipping Method Selector.

- **Order Summary** (`data-testid="order-summary"`): Displays the order subtotal, shipping cost, and final order total.
- **Order Subtotal** (`data-testid="order-subtotal"`): Displays a fixed subtotal of $50.00.
- **Shipping Methods** (`data-testid="shipping-methods"`): Displays three available shipping methods:
  - Standard Shipping: $5.00
  - Express Shipping: $15.00
  - Store Pickup: $0.00
- **Shipping Method Option** (`data-testid="shipping-method-{id}"`): Allows users to select a shipping method. Use `standard`, `express`, and `pickup` as the IDs.
- **Shipping Cost** (`data-testid="shipping-cost"`): Displays the cost of the currently selected shipping method.
- **Order Total** (`data-testid="order-total"`): Displays the order subtotal plus the selected shipping cost.
- Standard Shipping must be selected initially.
- Selecting another shipping method must update the selected method, shipping cost, and order total.
- Only one shipping method can be selected at a time.
- Display all monetary values with two decimal places.

For `next-js`, implement the page in `app/page.js` as a Client Component.
