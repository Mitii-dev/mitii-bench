# Step 12: order history

Add order pages for logged-in users, using the orders saved at checkout.

- `#/orders` (`orders-page`) lists the user's orders newest first as `order-row`s. Each row has `order-row-link` (to `#/orders/<id>`) containing `order-row-id`, plus `order-row-status` (with `data-status`) and `order-row-total`. Show `orders-empty` when there are none. Add a `nav-orders` header link.
- `#/orders/<id>` (`order-detail`) shows `order-detail-id`, `order-status` (with `data-status`), the items as `order-item`s, the address and the order summary. Show `order-not-found` for unknown ids and other users' orders.
- Statuses flow `placed` → `confirmed` → `shipped` → `out-for-delivery` → `delivered`. Show a timeline of `timeline-step`s with `data-status` and `data-state` (`done`, `current` or `todo`).
- `order-advance` is a demo control that moves the order to the next status. Hide it when delivered or cancelled.
- `order-cancel` sets the status to `cancelled`, only while `placed` or `confirmed`. A cancelled order shows `order-cancelled` instead of the timeline.
- Save every status change to the stored order and add `{ status, at }` to its `history` array.
- `order-buy-again` adds all the order's items to the cart in one cart update, then goes to `#/cart`. If the update fails, stay on the order.
- The confirmation page links to the order.
