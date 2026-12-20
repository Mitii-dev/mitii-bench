"use client";

import { useMemo, useState } from "react";
import { products } from "./products.js";

const MAX_COMPARE = 3;

const slugify = (value) =>
  String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const formatPrice = (price) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(price);

const specifications = [
  "brand",
  "category",
  "price",
  "rating",
  "processor",
  "ram",
  "storage",
  "display",
  "battery",
];

const getSpecificationValue = (product, key) => {
  if (key === "price") return formatPrice(product.price);
  if (key === "rating") return `${product.rating} / 5`;
  if (key === "brand" || key === "category") return product[key];

  return product.specifications?.[key] ?? "N/A";
};

export default function Page() {
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [comparisonCleared, setComparisonCleared] = useState(false);
  const [limitReached, setLimitReached] = useState(false);

  const categories = useMemo(
    () => ["All", ...new Set(products.map((product) => product.category))],
    [],
  );

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return products.filter((product) => {
      const matchesSearch =
        product.name.toLowerCase().includes(query) ||
        product.brand.toLowerCase().includes(query);

      const matchesCategory =
        category === "All" || product.category === category;

      return matchesSearch && matchesCategory;
    });
  }, [search, category]);

  const selectedIds = selectedProducts.map((product) => product.id);
  const comparisonCount = selectedProducts.length;
  const availableSlots = MAX_COMPARE - comparisonCount;

  const addToCompare = (product) => {
    if (selectedIds.includes(product.id)) return;

    if (comparisonCount >= MAX_COMPARE) {
      setLimitReached(true);
      return;
    }

    setSelectedProducts((previous) => [...previous, product]);
    setComparisonCleared(false);
    setLimitReached(false);
  };

  const removeProduct = (id) => {
    setSelectedProducts((previous) =>
      previous.filter((product) => product.id !== id),
    );
    setLimitReached(false);
  };

  const clearComparison = () => {
    setSelectedProducts([]);
    setLimitReached(false);
    setComparisonCleared(true);
  };

  const differingSpecifications = useMemo(() => {
    return specifications.filter((key) => {
      const values = selectedProducts.map((product) =>
        String(getSpecificationValue(product, key)),
      );

      return new Set(values).size > 1;
    });
  }, [selectedProducts]);

  return (
    <main className="app">
      <style>{`
        * { box-sizing: border-box; }
        body {
          margin: 0;
          font-family: Inter, system-ui, sans-serif;
          background: #f4f6fa;
          color: #172033;
        }
        .app { max-width: 1200px; margin: auto; padding: 28px 20px; }
        h1 { margin: 0 0 8px; }
        h2 { margin: 0 0 18px; font-size: 22px; }
        .subtitle { color: #657087; margin-bottom: 26px; }
        .dashboard {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 16px;
          margin-bottom: 28px;
        }
        .stat, .panel, .product-card {
          background: white;
          border: 1px solid #e2e7ef;
          border-radius: 12px;
          padding: 20px;
        }
        .stat-label { color: #68758a; font-size: 14px; }
        .stat-value { font-size: 28px; font-weight: 700; margin-top: 8px; }
        .filters {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          margin-bottom: 18px;
        }
        input, select {
          padding: 11px 13px;
          border: 1px solid #cbd3df;
          border-radius: 8px;
          font: inherit;
          background: white;
        }
        input { flex: 1; min-width: 200px; }
        button {
          cursor: pointer;
          border: 0;
          border-radius: 8px;
          padding: 10px 14px;
          font: inherit;
          font-weight: 600;
          background: #2458c6;
          color: white;
        }
        button:disabled { cursor: not-allowed; opacity: .55; }
        button.secondary { background: #e9edf5; color: #26334b; }
        button.danger { background: #fee9e9; color: #b42318; }
        .product-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
          gap: 16px;
        }
        .product-card h3 { margin: 0 0 14px; }
        .product-info { display: grid; gap: 9px; margin-bottom: 18px; }
        .product-info span { color: #68758a; }
        .product-info strong { float: right; color: #172033; }
        .panel { margin-top: 28px; overflow-x: auto; }
        .comparison-list { display: flex; flex-wrap: wrap; gap: 12px; }
        .comparison-item {
          display: flex;
          align-items: center;
          gap: 12px;
          background: #f4f6fa;
          border-radius: 8px;
          padding: 12px;
        }
        .comparison-item button { padding: 7px 10px; }
        .notice {
          padding: 12px;
          margin: 12px 0;
          border-radius: 8px;
          background: #fff3d6;
          color: #825500;
        }
        .success { background: #e5f8eb; color: #176536; }
        table { width: 100%; border-collapse: collapse; margin-top: 18px; min-width: 600px; }
        th, td { padding: 14px; text-align: left; border-bottom: 1px solid #e2e7ef; }
        th { background: #f4f6fa; }
        td.different { background: #fff5d8; font-weight: 600; }
        .empty { color: #68758a; padding: 18px 0; }
        @media (max-width: 600px) {
          .dashboard { grid-template-columns: 1fr; }
          .app { padding: 20px 12px; }
        }
      `}</style>

      <header>
        <h1>Product Comparison</h1>
        <p className="subtitle">
          Explore products and compare their specifications side by side.
        </p>
      </header>

      <section data-testid="comparison-dashboard" className="dashboard">
        <div className="stat">
          <div className="stat-label">Total Products</div>
          <div className="stat-value" data-testid="total-products">
            {products.length}
          </div>
        </div>

        <div className="stat">
          <div className="stat-label">Selected Products</div>
          <div className="stat-value" data-testid="selected-products-count">
            {comparisonCount}
          </div>
        </div>

        <div className="stat">
          <div className="stat-label">Available Comparison Slots</div>
          <div className="stat-value" data-testid="available-comparison-slots">
            {availableSlots}
          </div>
        </div>
      </section>

      <section data-testid="product-catalog">
        <h2>Product Catalog</h2>

        <div className="filters">
          <input
            type="search"
            placeholder="Search products by name or brand..."
            value={search}
            data-testid="product-search"
            onChange={(event) => setSearch(event.target.value)}
          />

          <button
            className="secondary"
            data-testid="clear-search"
            onClick={() => setSearch("")}
          >
            Clear Search
          </button>

          <select
            value={category}
            data-testid="category-filter"
            onChange={(event) => setCategory(event.target.value)}
          >
            {categories.map((item) => (
              <option
                key={item}
                value={item}
                data-testid={`category-option-${slugify(item)}`}
              >
                {item}
              </option>
            ))}
          </select>
        </div>

        <div data-testid="active-category">Active Category: {category}</div>

        <p data-testid="search-results">
          {filteredProducts.length} product(s) found
        </p>

        {filteredProducts.length === 0 ? (
          <p className="empty" data-testid="no-search-results">
            No products found. Try another search or category.
          </p>
        ) : (
          <div className="product-grid">
            {filteredProducts.map((product) => {
              const slug = slugify(product.name);
              const isSelected = selectedIds.includes(product.id);

              return (
                <article
                  key={product.id}
                  className="product-card"
                  data-testid={`product-card-${slug}`}
                >
                  <h3 data-testid={`product-name-${slug}`}>{product.name}</h3>

                  <div className="product-info">
                    <div>
                      <span>Brand</span>
                      <strong data-testid={`product-brand-${slug}`}>
                        {product.brand}
                      </strong>
                    </div>

                    <div>
                      <span>Category</span>
                      <strong data-testid={`product-category-${slug}`}>
                        {product.category}
                      </strong>
                    </div>

                    <div>
                      <span>Price</span>
                      <strong data-testid={`product-price-${slug}`}>
                        {formatPrice(product.price)}
                      </strong>
                    </div>

                    <div>
                      <span>Rating</span>
                      <strong data-testid={`product-rating-${slug}`}>
                        {product.rating}
                      </strong>
                    </div>
                  </div>

                  {isSelected && (
                    <p data-testid={`already-selected-${slug}`}>
                      Already selected
                    </p>
                  )}

                  <button
                    data-testid={`add-to-compare-${slug}`}
                    disabled={isSelected || comparisonCount >= MAX_COMPARE}
                    onClick={() => addToCompare(product)}
                  >
                    {isSelected ? "Selected" : "Add to Compare"}
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="panel" data-testid="comparison-section">
        <h2>Comparison</h2>

        <p>
          Selected Products:{" "}
          <strong data-testid="comparison-count">
            {comparisonCount} / {MAX_COMPARE}
          </strong>
        </p>

        {limitReached && (
          <p className="notice" data-testid="comparison-limit-message">
            You can compare a maximum of 3 products.
          </p>
        )}

        {comparisonCount >= MAX_COMPARE && (
          <p className="notice" data-testid="comparison-limit-message">
            Comparison limit reached. Remove a product to add another.
          </p>
        )}

        {comparisonCount === 0 ? (
          <p className="empty" data-testid="empty-comparison">
            No products selected for comparison.
          </p>
        ) : (
          <div className="comparison-list" data-testid="comparison-list">
            {selectedProducts.map((product) => {
              const slug = slugify(product.name);

              return (
                <div
                  className="comparison-item"
                  key={product.id}
                  data-testid={`comparison-item-${slug}`}
                >
                  <strong>{product.name}</strong>

                  <button
                    className="danger"
                    data-testid={`remove-product-${slug}`}
                    onClick={() => removeProduct(product.id)}
                  >
                    Remove
                  </button>
                </div>
              );
            })}
          </div>
        )}

        <div style={{ marginTop: 18 }}>
          <button
            className="secondary"
            data-testid="clear-comparison"
            disabled={comparisonCount === 0}
            onClick={clearComparison}
          >
            Clear Comparison
          </button>
        </div>

        {comparisonCleared && comparisonCount === 0 && (
          <p
            className="notice success"
            data-testid="comparison-cleared-message"
          >
            Comparison cleared successfully.
          </p>
        )}

        {comparisonCount < 2 ? (
          <p className="empty" data-testid="comparison-empty-state">
            Select at least 2 products to compare their specifications.
          </p>
        ) : (
          <table data-testid="comparison-table">
            <thead>
              <tr>
                <th>Specification</th>
                {selectedProducts.map((product) => (
                  <th
                    key={product.id}
                    data-testid={`comparison-header-${slugify(product.name)}`}
                  >
                    {product.name}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {specifications.map((key) => {
                const slug = slugify(key);
                const isDifferent = differingSpecifications.includes(key);

                return (
                  <tr key={key} data-testid={`specification-row-${slug}`}>
                    <th data-testid={`specification-label-${slug}`}>
                      {key.charAt(0).toUpperCase() + key.slice(1)}
                      {isDifferent && (
                        <span
                          data-testid={`specification-different-${slug}`}
                          title="Values differ"
                        >
                          {" "}
                          *
                        </span>
                      )}
                    </th>

                    {selectedProducts.map((product) => (
                      <td
                        key={product.id}
                        className={isDifferent ? "different" : ""}
                        data-testid={`specification-value-${slugify(product.name)}-${slug}`}
                      >
                        {getSpecificationValue(product, key)}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </main>
  );
}
