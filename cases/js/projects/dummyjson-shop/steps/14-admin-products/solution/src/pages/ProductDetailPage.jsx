import { useEffect, useState } from "react";
import { errorMessage } from "../api/client.js";
import { getProduct } from "../api/products.js";
import { findLocalProduct, isDeleted, isLocalId, withUpdates } from "../catalog/storage.js";
import { AddToCartButton } from "../components/AddToCartButton.jsx";
import { Comments } from "../components/Comments.jsx";
import { Reviews } from "../components/Reviews.jsx";
import { CompareToggle } from "../components/CompareToggle.jsx";
import { WishlistToggle } from "../components/WishlistToggle.jsx";
import { formatPrice } from "../format.js";

export function ProductDetailPage({ id }) {
  const [state, setState] = useState({ status: "loading", product: null, error: null });

  useEffect(() => {
    let active = true;
    const notFound = { status: "not-found", product: null, error: "This product doesn't exist." };
    if (isLocalId(id)) {
      const product = findLocalProduct(id);
      setState(product ? { status: "ready", product, error: null } : notFound);
      return undefined;
    }
    if (isDeleted(id)) {
      setState(notFound);
      return undefined;
    }
    setState({ status: "loading", product: null, error: null });
    getProduct(id)
      .then((product) => active && setState({ status: "ready", product: withUpdates(product), error: null }))
      .catch((error) => {
        if (!active) return;
        const status = error.response?.status === 404 ? "not-found" : "error";
        setState({ status, product: null, error: errorMessage(error, "Could not load this product") });
      });
    return () => {
      active = false;
    };
  }, [id]);

  return (
    <section data-testid="product-detail-page">
      <a href="#/products">← Back to products</a>
      {state.status === "loading" && (
        <p className="muted" data-testid="product-loading">
          Loading product…
        </p>
      )}
      {state.status === "not-found" && (
        <p className="error" data-testid="product-not-found">
          {state.error}
        </p>
      )}
      {state.status === "error" && (
        <p className="error" data-testid="product-error" role="alert">
          {state.error}
        </p>
      )}
      {state.status === "ready" && (
        <>
          <ProductDetail product={state.product} />
          <Reviews product={state.product} />
          <Comments product={state.product} />
        </>
      )}
    </section>
  );
}

function ProductDetail({ product }) {
  return (
    <article className="product-detail" data-testid="product-detail">
      {product.thumbnail && <img src={product.thumbnail} alt="" />}
      <div>
        <h1 data-testid="product-detail-title">{product.title}</h1>
        <p className="price" data-testid="product-detail-price">
          {formatPrice(product.price)}
        </p>
        <p data-testid="product-detail-description">{product.description}</p>
        <p className="muted">
          {product.brand ? `${product.brand} · ` : ""}
          {product.category} · rated {product.rating} · {product.stock} in stock
        </p>
        <div className="card-actions">
          <AddToCartButton productId={product.id} />
          <WishlistToggle product={product} />
          <CompareToggle productId={product.id} />
        </div>
      </div>
    </article>
  );
}
