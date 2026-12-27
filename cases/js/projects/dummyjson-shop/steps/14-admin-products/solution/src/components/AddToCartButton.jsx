import { useCart } from "../cart/CartContext.jsx";
import { isLocalId } from "../catalog/storage.js";

export function AddToCartButton({ productId }) {
  const { addItem, pending } = useCart();
  const local = isLocalId(productId);
  return (
    <button
      type="button"
      data-testid="add-to-cart"
      disabled={pending || local}
      title={local ? "Demo products added by an admin can't be ordered" : undefined}
      onClick={() => addItem(productId)}
    >
      Add to cart
    </button>
  );
}
