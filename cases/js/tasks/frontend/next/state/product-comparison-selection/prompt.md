Implement a product comparison selection feature.

- **Product Catalog** (`data-testid="product-catalog"`): Displays four selectable products with unique IDs: Product 1, Product 2, Product 3, and Product 4.
- **Product Option** (`data-testid="product-option-{id}"`): Allows users to add the corresponding product to the comparison list.
- **Comparison List** (`data-testid="comparison-list"`): Displays all currently selected products.
- **Selected Product** (`data-testid="comparison-item-{id}"`): Represents an individual product in the comparison list.
- **Remove Button** (`data-testid="remove-product-{id}"`): Removes the corresponding product from the comparison list.
- **Selection Count** (`data-testid="comparison-count"`): Displays the current number of selected products and updates whenever the selection changes.
- Users must not be able to add the same product more than once.
- Users can select a maximum of three products at a time. Additional products must not be added when the limit is reached.
- Removing a selected product must allow another product to be selected.

For `next-js`, use the existing Next.js App Router starter. Implement the page in `app/page.jsx` as a Client Component.
