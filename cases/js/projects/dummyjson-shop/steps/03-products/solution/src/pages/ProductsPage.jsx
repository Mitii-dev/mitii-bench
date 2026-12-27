import { useEffect, useState } from "react";
import { errorMessage } from "../api/client.js";
import { listCategories, listProducts, PAGE_SIZE } from "../api/products.js";
import { ProductCard } from "../components/ProductCard.jsx";

export function ProductsPage() {
  const [filters, setFilters] = useState({ page: 0, query: "", category: "" });
  const [draft, setDraft] = useState("");
  const [categories, setCategories] = useState([]);
  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState({ status: "loading", products: [], total: 0, error: null });

  useEffect(() => {
    let active = true;
    listCategories()
      .then((data) => active && setCategories(data))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setResult((prev) => ({ ...prev, status: "loading", error: null }));
    listProducts(filters)
      .then((data) => {
        if (active) setResult({ status: "ready", products: data.products, total: data.total, error: null });
      })
      .catch((error) => {
        if (active) {
          setResult({ status: "error", products: [], total: 0, error: errorMessage(error, "Could not load products") });
        }
      });
    return () => {
      active = false;
    };
  }, [filters, reloadKey]);

  const pageCount = Math.max(1, Math.ceil(result.total / PAGE_SIZE));

  function onSearch(event) {
    event.preventDefault();
    setFilters({ page: 0, query: draft.trim(), category: "" });
  }

  function onCategory(event) {
    setDraft("");
    setFilters({ page: 0, query: "", category: event.target.value });
  }

  return (
    <section data-testid="products-page">
      <h1>Products</h1>
      <div className="toolbar">
        <form className="search" onSubmit={onSearch} role="search">
          <input
            data-testid="search-input"
            type="search"
            placeholder="Search products"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <button type="submit" data-testid="search-submit">
            Search
          </button>
        </form>
        <select data-testid="category-select" value={filters.category} onChange={onCategory}>
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {result.status === "loading" && (
        <p className="muted" data-testid="products-loading">
          Loading products…
        </p>
      )}
      {result.status === "error" && (
        <div className="error" data-testid="products-error" role="alert">
          <p>{result.error}</p>
          <button type="button" data-testid="products-retry" onClick={() => setReloadKey((k) => k + 1)}>
            Retry
          </button>
        </div>
      )}
      {result.status === "ready" && result.products.length === 0 && (
        <p className="muted" data-testid="products-empty">
          No products match.
        </p>
      )}
      {result.status === "ready" && result.products.length > 0 && (
        <div className="product-grid" data-testid="product-grid">
          {result.products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}

      <nav className="pagination">
        <button
          type="button"
          data-testid="page-prev"
          disabled={filters.page === 0 || result.status === "loading"}
          onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
        >
          Previous
        </button>
        <span data-testid="page-indicator">
          Page {filters.page + 1} of {pageCount}
        </span>
        <button
          type="button"
          data-testid="page-next"
          disabled={filters.page + 1 >= pageCount || result.status === "loading"}
          onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
        >
          Next
        </button>
      </nav>
    </section>
  );
}
