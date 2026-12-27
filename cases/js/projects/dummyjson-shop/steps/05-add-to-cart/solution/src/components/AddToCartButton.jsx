import { useCart } from "../cart/CartContext.jsx";

export function AddToCartButton({ productId }) {
  const { addItem, pending } = useCart();
  return (
    <button type="button" data-testid="add-to-cart" disabled={pending} onClick={() => addItem(productId)}>
      Add to cart
    </button>
  );
}
