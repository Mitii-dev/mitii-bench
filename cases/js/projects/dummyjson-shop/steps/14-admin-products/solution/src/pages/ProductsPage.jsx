import { useEffect, useMemo, useState } from "react";
import { errorMessage } from "../api/client.js";
import { listCategories, listProducts, PAGE_SIZE, SORT_OPTIONS } from "../api/products.js";
import { mergeCatalog } from "../catalog/storage.js";
import { ProductCard } from "../components/ProductCard.jsx";
import { navigate, useRoute, withQuery } from "../router.js";

function readFilters(query) {
  const page = Math.max(1, Number.parseInt(query.get("page") ?? "1", 10) || 1);
  const sort = query.get("sort") ?? "relevance";
  return {
    page: page - 1,
    query: query.get("q") ?? "",
    category: query.get("q") ? "" : (query.get("category") ?? ""),
    sort: SORT_OPTIONS.some((o) => o.value === sort) ? sort : "relevance",
  };
}

function writeFilters({ page, query, category, sort }) {
  navigate(
    withQuery("/products", {
      q: query,
      category,
      sort: sort === "relevance" ? null : sort,
      page: page > 0 ? page + 1 : null,
    }),
  );
}

export function ProductsPage() {
  const route = useRoute();
  const queryString = route.query.toString();
  const filters = useMemo(() => readFilters(new URLSearchParams(queryString)), [queryString]);
  const [draft, setDraft] = useState(filters.query);
  const [categories, setCategories] = useState([]);
  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState({ status: "loading", products: [], total: 0, error: null });

  useEffect(() => setDraft(filters.query), [filters.query]);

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
        if (!active) return;
        const prepend = filters.page === 0 && !filters.query && filters.sort === "relevance";
        const products = mergeCatalog(data.products, { prepend, category: filters.category });
        setResult({ status: "ready", products, total: data.total, error: null });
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
    writeFilters({ ...filters, page: 0, query: draft.trim(), category: "" });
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
        <select
          data-testid="category-select"
          aria-label="Category"
          value={filters.category}
          onChange={(e) => writeFilters({ ...filters, page: 0, query: "", category: e.target.value })}
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          data-testid="sort-select"
          aria-label="Sort by"
          value={filters.sort}
          onChange={(e) => writeFilters({ ...filters, page: 0, sort: e.target.value })}
        >
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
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
          onClick={() => writeFilters({ ...filters, page: filters.page - 1 })}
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
          onClick={() => writeFilters({ ...filters, page: filters.page + 1 })}
        >
          Next
        </button>
      </nav>
    </section>
  );
}
