# Step 9: compare products

Let shoppers compare up to 4 products side by side.

- Add a `compare-toggle` (with `aria-pressed`) to every product card and to `product-detail`. Keep the selected ids in `localStorage["shop:compare"]` (an array of numbers, in the order added).
- Adding a 5th product does nothing except show `compare-error` saying the limit is 4. The error goes away after the next successful change.
- Show the count in the header as `compare-count`, linking to `#/compare`.
- The `#/compare` page (`compare-page`) loads each product with `GET /products/:id` and shows a `compare-table`:
  - one `compare-product` header per product, in order, with `compare-product-title` and `compare-remove`
  - rows `compare-row-<field>` for `price`, `rating`, `brand`, `category`, `stock`, `availabilityStatus`, `warrantyInformation`, `shippingInformation` and `returnPolicy`. Each row has a `th` label, then one `td` per product. Format the price like the rest of the shop and show `—` for missing values.
  - `data-best="true"` on the lowest price and the highest rating
- Drop ids whose product returns 404. With fewer than 2 products, show `compare-empty` instead of the table. `compare-clear` removes everything.
