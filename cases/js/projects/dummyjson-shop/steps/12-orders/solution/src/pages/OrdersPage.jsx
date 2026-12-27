import { useAuth } from "../auth/AuthContext.jsx";
import { formatCents } from "../checkout/pricing.js";
import { statusLabel } from "../orders/status.js";
import { readOrders } from "../orders/storage.js";

export function OrdersPage() {
  const { user } = useAuth();
  const orders = [...readOrders(user.id)].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

  return (
    <section data-testid="orders-page">
      <h1>Your orders</h1>
      {orders.length === 0 && (
        <p className="muted" data-testid="orders-empty">
          No orders yet. <a href="#/products">Start shopping</a>
        </p>
      )}
      <ul className="orders">
        {orders.map((order) => (
          <li key={order.id} className="order-row" data-testid="order-row">
            <a data-testid="order-row-link" href={`#/orders/${order.id}`}>
              <span data-testid="order-row-id">{order.id}</span>
            </a>
            <span className="muted">{new Date(order.createdAt).toLocaleDateString()}</span>
            <span data-testid="order-row-status" data-status={order.status}>
              {statusLabel(order.status)}
            </span>
            <span data-testid="order-row-total">{formatCents(order.pricing.total)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
