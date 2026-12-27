import { useCart } from "../cart/CartContext.jsx";
import { formatPrice } from "../format.js";
import { useWishlist } from "../wishlist/WishlistContext.jsx";

export function WishlistPage() {
  const { items, remove } = useWishlist();
  const { addItem, pending } = useCart();

  async function moveToCart(id) {
    if (await addItem(id)) remove(id);
  }

  return (
    <section data-testid="wishlist-page">
      <h1>Wishlist</h1>
      {items.length === 0 && (
        <p className="muted" data-testid="wishlist-empty">
          Nothing saved yet.
        </p>
      )}
      <ul className="wishlist">
        {items.map((item) => (
          <li key={item.id} className="wishlist-item" data-testid="wishlist-item">
            {item.thumbnail && <img src={item.thumbnail} alt="" />}
            <a data-testid="wishlist-item-title" href={`#/products/${item.id}`}>
              {item.title}
            </a>
            <span data-testid="wishlist-item-price">{formatPrice(item.price)}</span>
            <button
              type="button"
              data-testid="wishlist-move-to-cart"
              disabled={pending}
              onClick={() => moveToCart(item.id)}
            >
              Move to cart
            </button>
            <button type="button" data-testid="wishlist-remove" onClick={() => remove(item.id)}>
              Remove
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
