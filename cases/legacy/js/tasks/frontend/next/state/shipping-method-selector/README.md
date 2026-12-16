# shipping method selector

# Shipping Method Selector

## Goal

Implement a shipping method selector that allows users to choose a shipping option and updates the shipping cost and order total accordingly.

## Ecosystem

`js`

## Starter

`next-js`

## How we check

- The order subtotal starts at $50.00.
- Standard Shipping is selected initially, with a shipping cost of $5.00.
- Express Shipping updates the shipping cost to $15.00 and order total to $65.00.
- Store Pickup updates the shipping cost to $0.00 and order total to $50.00.
- Switching back to Standard Shipping restores the shipping cost to $5.00 and order total to $55.00.
- All monetary values use two decimal places.

## Local verify

```bash
pnpm case:validate
pnpm case:dry-run frontend-shipping-method-selector-next
```
