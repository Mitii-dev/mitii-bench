# Product Comparison App

Build a functional Product Comparison App using React and JavaScript.

## Required Features & Test IDs

- **Dashboard** (`data-testid="comparison-dashboard"`):
  - Total Products (`total-products`)
  - Selected Products Count (`selected-products-count`)
  - Available Comparison Slots (`available-comparison-slots`)
  - All values update dynamically.

- **Product Catalog** (`data-testid="product-catalog"`):
  - Load and display products from `../src/products.js`.
  - Each product card displays name, brand, category, price, and rating.
  - Product Card (`product-card-{product-slug}`)
  - Product Name (`product-name-{product-slug}`)
  - Product Brand (`product-brand-{product-slug}`)
  - Product Category (`product-category-{product-slug}`)
  - Product Price (`product-price-{product-slug}`)
  - Product Rating (`product-rating-{product-slug}`)
  - Add to Compare Button (`add-to-compare-{product-slug}`)
  - Already Selected Indicator (`already-selected-{product-slug}`)
  - Disable the Add to Compare button when the product is already selected.

- **Search & Filter**:
  - Search products by name or brand using case-insensitive partial matching.
  - Filter products by category.
  - Search and category filters must work together.
  - Search Input (`product-search`)
  - Clear Search Button (`clear-search`)
  - Search Results (`search-results`)
  - No Search Results Message (`no-search-results`)
  - Category Filter (`category-filter`)
  - Category Option (`category-option-{category-slug}`)
  - Active Category (`active-category`)

- **Comparison Section** (`data-testid="comparison-section"`):
  - Allow comparing a maximum of 3 products.
  - Prevent duplicate selections.
  - Show a message when the comparison limit is reached.
  - Allow removing individual products and clearing all selections.
  - Update the comparison count and available slots dynamically.
  - Comparison Count (`comparison-count`)
  - Comparison List (`comparison-list`)
  - Comparison Item (`comparison-item-{product-slug}`)
  - Remove Product Button (`remove-product-{product-slug}`)
  - Clear Comparison Button (`clear-comparison`)
  - Comparison Limit Message (`comparison-limit-message`)
  - Empty Comparison Message (`empty-comparison`)
  - Comparison Cleared Message (`comparison-cleared-message`)

- **Comparison Table**:
  - Display selected products side by side.
  - Compare brand, category, price, rating, processor, RAM, storage, display, and battery.
  - Highlight specification values that differ.
  - Update the table dynamically when products are added or removed.
  - Hide the table when fewer than 2 products are selected.
  - Comparison Table (`comparison-table`)
  - Product Header (`comparison-header-{product-slug}`)
  - Specification Row (`specification-row-{specification-slug}`)
  - Specification Label (`specification-label-{specification-slug}`)
  - Specification Value (`specification-value-{product-slug}-{specification-slug}`)
  - Different Specification Indicator (`specification-different-{specification-slug}`)
  - Comparison Empty State (`comparison-empty-state`)

## Implementation Requirements

- Use React functional components and hooks.
- Implement the UI in `app/page.jsx` as a Next.js App Router client component.
- Load the provided product dataset from `src/products.js`.
- Use minimal CSS with a clean, responsive layout.
- No API calls, backend, localStorage, sessionStorage, or persistence.
- Prioritize functionality, predictable behavior, and testability.

## Test ID Naming Convention

Generate product and specification test IDs dynamically.

- Convert text to lowercase.
- Replace spaces, dots, underscores, and special characters with hyphens.
- Remove leading and trailing hyphens.

Examples:

- `MacBook Air M4` → `macbook-air-m4`
- `Next.js Laptop` → `next-js-laptop`
- `Processor` → `processor`
