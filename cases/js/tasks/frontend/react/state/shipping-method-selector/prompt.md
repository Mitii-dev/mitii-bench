# Shipping & Checkout Configuration App

Build a functional Shipping & Checkout Configuration App using React and JavaScript.

## Required Features & Test IDs

- **Checkout Dashboard** (`data-testid="checkout-dashboard"`):
  - Order Subtotal (`order-subtotal`)
  - Shipping Cost (`shipping-cost`)
  - Discount Amount (`discount-amount`)
  - Tax Amount (`tax-amount`)
  - Order Total (`order-total`)
  - All values update dynamically.

- **Shipping Methods** (`data-testid="shipping-methods"`):
  - Standard Shipping, Express Shipping, Same-Day Delivery, and Store Pickup.
  - Display cost, estimated delivery time, and availability for each method.
  - Allow selecting one shipping method at a time.
  - Shipping Method (`shipping-method-{method-id}`)
  - Shipping Cost (`shipping-cost-{method-id}`)
  - Delivery Estimate (`delivery-estimate-{method-id}`)
  - Selected Shipping Method (`selected-shipping-method`)
  - Unavailable Method Message (`shipping-unavailable-{method-id}`)
  - Update delivery options and order totals when the shipping method changes.

- **Delivery Address** (`data-testid="delivery-address"`):
  - Provide saved address selection and an option to add a new address.
  - Address fields include full name, street, city, postal code, and country.
  - Validate required fields.
  - Saved Address (`saved-address-{address-id}`)
  - Address Selector (`address-selector`)
  - Full Name (`address-full-name`)
  - Street (`address-street`)
  - City (`address-city`)
  - Postal Code (`address-postal-code`)
  - Country (`address-country`)
  - Address Validation Message (`address-validation-message`)

- **Delivery Scheduling** (`data-testid="delivery-scheduling"`):
  - Allow selecting an available delivery date and time slot using select.
  - Available dates and slots must depend on the selected shipping method.
  - Store Pickup must use pickup scheduling instead of delivery scheduling.
  - Delivery Date (`delivery-date`)
  - Delivery Time Slot (`delivery-time-slot`)
  - Pickup Time Slot (`pickup-time-slot`)
  - Scheduling Error (`scheduling-error`)

- **Shipping Rules**:
  - Apply free shipping when the subtotal reaches a configurable threshold.
  - Restrict Express and Same-Day Delivery based on address eligibility.
  - Display eligibility and free shipping messages dynamically.
  - Free Shipping Threshold (`free-shipping-threshold`)
  - Free Shipping Message (`free-shipping-message`)
  - Shipping Eligibility (`shipping-eligibility`)
  - Shipping Rules Message (`shipping-rules-message`)

- **Promo Code** (`data-testid="promo-code-section"`):
  - Support valid and invalid promo codes.
  - Allow applying and removing discounts.
  - Update discount and order total dynamically.
  - Promo Code Input (`promo-code-input`)
  - Apply Promo Code (`apply-promo-code`)
  - Remove Promo Code (`remove-promo-code`)
  - Promo Code Message (`promo-code-message`)
  - Applied Discount (`applied-discount`)

- **Order Summary** (`data-testid="order-summary"`):
  - Display subtotal, shipping, discount, tax, and final total.
  - Calculate tax based on the discounted subtotal and shipping cost.
  - Order Subtotal (`order-subtotal`)
  - Shipping Cost (`shipping-cost`)
  - Discount Amount (`discount-amount`)
  - Tax Amount (`tax-amount`)
  - Order Total (`order-total`)

- **Checkout Validation**:
  - Prevent checkout when address, shipping method, or required scheduling details are invalid.
  - Display appropriate validation messages.
  - Disable checkout when required information is incomplete.
  - Checkout Button (`checkout-button`)
  - Checkout Validation Message (`checkout-validation-message`)

- **Order Confirmation**:
  - Display a confirmation view after successful checkout.
  - Show shipping method, delivery estimate, address, and final order total.
  - Confirmation Container (`order-confirmation`)
  - Confirmation Shipping Method (`confirmation-shipping-method`)
  - Confirmation Delivery Estimate (`confirmation-delivery-estimate`)
  - Confirmation Address (`confirmation-address`)
  - Confirmation Total (`confirmation-total`)
  - Continue Shopping Button (`continue-shopping`)

## Implementation Requirements

- Use React functional components and hooks.
- Keep implementation in `src/App.jsx` and `src/App.css`.
- Export the main component as a named export.
- Use immutable state updates and dynamically calculated values.
- Add `data-testid` to all interactive controls and important dynamic UI elements required for testing.
- Minimal CSS with a clean, responsive layout.
- No API calls, backend, localStorage, sessionStorage, or persistence.
- Use a fixed local dataset for addresses, shipping methods, delivery slots, and promo codes.
- Prioritize functionality, predictable behavior, and testability.
