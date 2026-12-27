import { useCart } from "../cart/CartContext.jsx";

export function CartActionError() {
  const { actionError, dismissError } = useCart();
  if (!actionError) return null;
  return (
    <div className="error banner" data-testid="cart-action-error" role="alert">
      {actionError}{" "}
      <button type="button" onClick={dismissError}>
        Dismiss
      </button>
    </div>
  );
}
