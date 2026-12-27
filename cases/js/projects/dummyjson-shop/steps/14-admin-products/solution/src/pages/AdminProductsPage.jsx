import { useEffect, useState } from "react";
import { errorMessage } from "../api/client.js";
import { createProduct, deleteProduct, listAllProducts, listCategories, updateProduct } from "../api/products.js";
import { isLocalId, mergeCatalog, readCatalog, writeCatalog } from "../catalog/storage.js";
import { formatPrice } from "../format.js";

const EMPTY_FORM = { title: "", price: "", stock: "", category: "", description: "" };

function validate(form) {
  const errors = {};
  if (!form.title.trim()) errors.title = "Title is required.";
  const price = Number(form.price);
  if (!form.price.trim() || !Number.isFinite(price) || price <= 0) errors.price = "Price must be more than 0.";
  const stock = Number(form.stock);
  if (!form.stock.trim() || !Number.isInteger(stock) || stock < 0) errors.stock = "Stock must be a whole number, 0 or more.";
  return errors;
}

const toFields = (form) => ({
  title: form.title.trim(),
  price: Number(form.price),
  stock: Number(form.stock),
  category: form.category,
  description: form.description.trim(),
});

export function AdminProductsPage() {
  const [apiProducts, setApiProducts] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loadError, setLoadError] = useState(null);
  const [, setVersion] = useState(0);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [errors, setErrors] = useState({});
  const [actionError, setActionError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    listAllProducts()
      .then((list) => active && setApiProducts(list))
      .catch((error) => active && setLoadError(errorMessage(error, "Could not load products")));
    listCategories()
      .then((list) => active && setCategories(list))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const products = apiProducts ? mergeCatalog(apiProducts, { prepend: true }) : [];

  function changeCatalog(change) {
    const catalog = readCatalog();
    change(catalog);
    writeCatalog(catalog);
    setVersion((v) => v + 1);
  }

  function resetForm() {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setErrors({});
  }

  function startEdit(product) {
    setEditingId(product.id);
    setErrors({});
    setActionError(null);
    setForm({
      title: product.title ?? "",
      price: String(product.price ?? ""),
      stock: String(product.stock ?? ""),
      category: product.category ?? "",
      description: product.description ?? "",
    });
  }

  async function run(action) {
    setBusy(true);
    setActionError(null);
    try {
      await action();
      return true;
    } catch (error) {
      setActionError(errorMessage(error, "The product change failed"));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function onSave(event) {
    event.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    const fields = toFields(form);

    let ok;
    if (editingId === null) {
      ok = await run(async () => {
        const created = await createProduct(fields);
        changeCatalog((catalog) => {
          const id = `local-${catalog.nextId}`;
          catalog.nextId += 1;
          catalog.created.push({ ...fields, id, apiId: created.id, rating: 0, reviews: [], thumbnail: "" });
        });
      });
    } else if (isLocalId(editingId)) {
      ok = await run(async () =>
        changeCatalog((catalog) => {
          catalog.created = catalog.created.map((p) => (p.id === editingId ? { ...p, ...fields } : p));
        }),
      );
    } else {
      ok = await run(async () => {
        await updateProduct(editingId, fields);
        changeCatalog((catalog) => {
          catalog.updated[String(editingId)] = { ...catalog.updated[String(editingId)], ...fields };
        });
      });
    }
    if (ok) resetForm();
  }

  async function onDelete(product) {
    await run(async () => {
      if (!isLocalId(product.id)) await deleteProduct(product.id);
      changeCatalog((catalog) => {
        if (isLocalId(product.id)) {
          catalog.created = catalog.created.filter((p) => p.id !== product.id);
        } else {
          catalog.deleted = [...catalog.deleted, Number(product.id)];
          delete catalog.updated[String(product.id)];
        }
      });
    });
    if (editingId === product.id) resetForm();
  }

  return (
    <section data-testid="admin-page">
      <h1>Manage products</h1>
      <p className="muted">DummyJSON doesn&apos;t save changes, so they are kept in this browser.</p>

      <form className="admin-form" data-testid="admin-form" onSubmit={onSave} noValidate>
        <h2>{editingId === null ? "New product" : "Edit product"}</h2>
        {[
          ["title", "Title"],
          ["price", "Price"],
          ["stock", "Stock"],
        ].map(([key, label]) => (
          <label key={key}>
            {label}
            <input
              data-testid={`admin-${key}`}
              inputMode={key === "title" ? undefined : "decimal"}
              value={form[key]}
              onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
            />
            {errors[key] && (
              <span className="error" data-testid={`admin-error-${key}`}>
                {errors[key]}
              </span>
            )}
          </label>
        ))}
        <label>
          Category
          <select
            data-testid="admin-category"
            value={form.category}
            onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
          >
            <option value="">No category</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Description
          <textarea
            data-testid="admin-description"
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          />
        </label>
        <button type="submit" data-testid="admin-save" disabled={busy}>
          {editingId === null ? "Create product" : "Save changes"}
        </button>
        {editingId !== null && (
          <button type="button" data-testid="admin-cancel" onClick={resetForm}>
            Cancel
          </button>
        )}
      </form>

      {actionError && (
        <p className="error" data-testid="admin-error" role="alert">
          {actionError}
        </p>
      )}
      {loadError && (
        <p className="error" role="alert">
          {loadError}
        </p>
      )}
      {!apiProducts && !loadError && <p className="muted">Loading products…</p>}

      <table className="admin-table">
        <tbody>
          {products.map((product) => (
            <tr key={product.id} data-testid="admin-product-row">
              <td data-testid="admin-product-title">{product.title}</td>
              <td data-testid="admin-product-price">{formatPrice(product.price)}</td>
              <td>{product.stock}</td>
              <td>
                <button type="button" data-testid="admin-edit" disabled={busy} onClick={() => startEdit(product)}>
                  Edit
                </button>
                <button type="button" data-testid="admin-delete" disabled={busy} onClick={() => onDelete(product)}>
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
