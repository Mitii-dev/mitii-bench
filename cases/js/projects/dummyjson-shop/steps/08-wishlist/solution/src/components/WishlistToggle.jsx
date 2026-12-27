import { useWishlist } from "../wishlist/WishlistContext.jsx";

export function WishlistToggle({ product }) {
  const { has, toggle } = useWishlist();
  const saved = has(product.id);
  return (
    <button
      type="button"
      className="wishlist-toggle"
      data-testid="wishlist-toggle"
      aria-pressed={saved}
      aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
      onClick={() => toggle(product)}
    >
      {saved ? "♥ Saved" : "♡ Save"}
    </button>
  );
}
