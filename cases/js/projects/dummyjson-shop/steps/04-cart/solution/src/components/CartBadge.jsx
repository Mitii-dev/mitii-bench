import { useAuth } from "../auth/AuthContext.jsx";
import { useCart } from "../cart/CartContext.jsx";

export function CartBadge() {
  const { status } = useAuth();
  const { cart } = useCart();
  if (status !== "authenticated") return null;
  return (
    <span className="badge" data-testid="cart-count">
      {cart?.totalQuantity ?? 0}
    </span>
  );
}
