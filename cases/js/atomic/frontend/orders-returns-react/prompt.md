# Orders and Returns

Build an order-management experience in `src/App.jsx` using the provided React starter.

## Required experience

### 1. Order list and selection

- Show multiple orders with an order ID, date, status, and total.
- Allow the user to select an order and view its details.
- Clearly distinguish the selected order.
- Include these sample orders:
  - `ORD-2048`: Processing, cancellation eligible.
  - `ORD-2047`: Delivered, return eligible.
  - `ORD-2049`: Confirmed, with an inventory availability change.

### 2. Order tracking

- Show a status timeline for the selected order.
- Each timeline step must have a label and a completed, current, or upcoming state.
- The timeline must reflect the selected order's current status.
- Use `data-testid="order-timeline"` for the timeline.

### 3. Delivery slots

- For an eligible order, show available delivery slots in a labelled select control.
- Allow the user to select a different slot and save the change.
- Show the updated slot after saving.
- Do not update the displayed slot before the user saves the selection.

### 4. Cancellation eligibility

- Allow cancellation only when the selected order is eligible.
- `ORD-2048` is eligible while its status is Processing.
- Show a confirmation dialog before cancelling.
- On confirmation, update the order status to Cancelled, update its timeline, and disable further cancellation.
- Orders that are not eligible must not expose an active cancellation action.

### 5. Returns and partial refunds

- Show return controls only for eligible delivered orders.
- `ORD-2047` contains:
  - Wireless Keyboard: quantity 1, unit price $80.00.
  - Ceramic Mug: quantity 2, unit price $15.00.
- Let the user specify a return quantity that is greater than zero and no greater than the purchased quantity.
- Require a return reason.
- Display the estimated refund before submission.
- Calculate the refund from the selected item's unit price multiplied by the return quantity.
- Submitting a return must show a confirmation and the requested refund amount.
- A partial return must not be treated as a return of the entire order.
- Use `data-testid="return-refund-preview"` for the refund preview.

### 6. Inventory changes

- `ORD-2049` contains a Desk Lamp order for quantity 2, but only 1 is available.
- Clearly explain the inventory change and the affected quantity.
- Let the user accept the available quantity or remove the unavailable item.
- Update the displayed item quantity and order total after either action.
- Do not silently represent the original quantity as fulfilled.

## Required test IDs

Use these exact IDs:

- `orders-dashboard`
- `order-list`
- `order-details`
- `order-timeline`
- `delivery-slot`
- `update-delivery-slot`
- `cancel-order`
- `cancellation-dialog`
- `confirm-cancellation`
- `return-section`
- `return-quantity`
- `return-reason`
- `return-refund-preview`
- `submit-return`
- `inventory-change`
- `accept-available-quantity`
- `remove-unavailable-item`

## Interaction and accessibility requirements

- Use semantic buttons, labels, selects, and inputs.
- Every form control must have an accessible label.
- Keep order state consistent when switching between orders.
- Disable or hide actions that are not valid for the selected order.
- Show clear feedback after successful updates.
- Prevent invalid return quantities and empty return reasons.
- Keep the implementation self-contained in `src/App.jsx`.
- Do not add external dependencies or separate CSS files.
