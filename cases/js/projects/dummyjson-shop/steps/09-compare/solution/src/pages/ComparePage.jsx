import { useEffect, useState } from "react";
import { errorMessage } from "../api/client.js";
import { getProduct } from "../api/products.js";
import { useCompare } from "../compare/CompareContext.jsx";
import { formatPrice } from "../format.js";

const show = (value) => (value === undefined || value === null || value === "" ? "—" : String(value));

const ROWS = [
  { field: "price", label: "Price", format: formatPrice, best: "min" },
  { field: "rating", label: "Rating", format: show, best: "max" },
  { field: "brand", label: "Brand", format: show },
  { field: "category", label: "Category", format: show },
  { field: "stock", label: "Stock", format: show },
  { field: "availabilityStatus", label: "Availability", format: show },
  { field: "warrantyInformation", label: "Warranty", format: show },
  { field: "shippingInformation", label: "Shipping", format: show },
  { field: "returnPolicy", label: "Returns", format: show },
];

export function ComparePage() {
  const { ids, remove, clear } = useCompare();
  const [loaded, setLoaded] = useState({});
  const [loadError, setLoadError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const idsKey = ids.join(",");

  useEffect(() => {
    const missing = ids.filter((id) => !loaded[id]);
    if (missing.length === 0) return undefined;
    let active = true;
    setLoadError(null);
    Promise.allSettled(missing.map((id) => getProduct(id))).then((results) => {
      if (!active) return;
      const found = {};
      const gone = [];
      let failure = null;
      results.forEach((result, i) => {
        if (result.status === "fulfilled") found[missing[i]] = result.value;
        else if (result.reason?.response?.status === 404) gone.push(missing[i]);
        else failure ??= errorMessage(result.reason, "Could not load products to compare");
      });
      setLoaded((prev) => ({ ...prev, ...found }));
      if (gone.length) remove(gone);
      setLoadError(failure);
    });
    return () => {
      active = false;
    };
    // `loaded` is read but only `ids` (and retries) decide when to fetch.
  }, [idsKey, reloadKey]);

  const products = ids.map((id) => loaded[id]).filter(Boolean);
  const ready = products.length === ids.length;

  return (
    <section data-testid="compare-page">
      <h1>Compare products</h1>
      {loadError && (
        <div className="error" data-testid="compare-load-error" role="alert">
          <p>{loadError}</p>
          <button type="button" onClick={() => setReloadKey((k) => k + 1)}>
            Retry
          </button>
        </div>
      )}
      {ids.length < 2 && (
        <p className="muted" data-testid="compare-empty">
          Add at least 2 products to compare.
        </p>
      )}
      {ids.length >= 2 && !ready && !loadError && <p className="muted">Loading…</p>}
      {ids.length >= 2 && ready && (
        <>
          <button type="button" data-testid="compare-clear" onClick={clear}>
            Clear all
          </button>
          <table className="compare-table" data-testid="compare-table">
            <thead>
              <tr>
                <th scope="col">Product</th>
                {products.map((p) => (
                  <th key={p.id} scope="col" data-testid="compare-product">
                    <a data-testid="compare-product-title" href={`#/products/${p.id}`}>
                      {p.title}
                    </a>
                    <button type="button" data-testid="compare-remove" onClick={() => remove([p.id])}>
                      Remove
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row) => {
                const values = products.map((p) => p[row.field]);
                const numbers = values.filter((v) => typeof v === "number");
                const target = row.best === "min" ? Math.min(...numbers) : row.best === "max" ? Math.max(...numbers) : null;
                return (
                  <tr key={row.field} data-testid={`compare-row-${row.field}`}>
                    <th scope="row">{row.label}</th>
                    {products.map((p) => (
                      <td key={p.id} data-best={row.best && p[row.field] === target ? "true" : undefined}>
                        {row.format(p[row.field])}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}
