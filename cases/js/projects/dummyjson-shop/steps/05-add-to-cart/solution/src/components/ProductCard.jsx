import { formatPrice } from "../format.js";
import { AddToCartButton } from "./AddToCartButton.jsx";

export function ProductCard({ product }) {
  return (
    <article className="product-card" data-testid="product-card">
      <a className="product-link" data-testid="product-link" href={`#/products/${product.id}`}>
        {product.thumbnail && <img src={product.thumbnail} alt="" loading="lazy" />}
        <h2 data-testid="product-title">{product.title}</h2>
      </a>
      <p data-testid="product-price">{formatPrice(product.price)}</p>
      <AddToCartButton productId={product.id} />
    </article>
  );
}
