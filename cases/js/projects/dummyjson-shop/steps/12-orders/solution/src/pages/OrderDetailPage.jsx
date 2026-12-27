import { useState } from "react";
import { useAuth } from "../auth/AuthContext.jsx";
import { useCart } from "../cart/CartContext.jsx";
import { OrderSummary } from "../components/OrderSummary.jsx";
import { formatPrice } from "../format.js";
import { canCancel, nextStatus, ORDER_STATUSES, statusLabel, stepState } from "../orders/status.js";
import { findOrder, updateOrder } from "../orders/storage.js";
import { navigate } from "../router.js";

export function OrderDetailPage({ id }) {
  const { user } = useAuth();
  const { addLines, pending } = useCart();
  const [order, setOrder] = useState(() => findOrder(user.id, id));

  if (!order) {
    return (
      <p className="error" data-testid="order-not-found">
        Order not found.
      </p>
    );
  }

  function changeStatus(status) {
    const at = new Date().toISOString();
    setOrder(
      updateOrder(user.id, order.id, (o) => ({ ...o, status, history: [...(o.history ?? []), { status, at }] })),
    );
  }

  async function buyAgain() {
    if (await addLines(order.items.map((item) => ({ id: item.id, quantity: item.quantity })))) navigate("/cart");
  }

  const next = nextStatus(order.status);

  return (
    <section data-testid="order-detail">
      <a href="#/orders">← All orders</a>
      <h1>
        Order <span data-testid="order-detail-id">{order.id}</span>
      </h1>
      <p>
        Status:{" "}
        <strong data-testid="order-status" data-status={order.status}>
          {statusLabel(order.status)}
        </strong>
      </p>

      {order.status === "cancelled" ? (
        <p className="error" data-testid="order-cancelled">
          This order was cancelled.
        </p>
      ) : (
        <ol className="timeline">
          {ORDER_STATUSES.map((step) => (
            <li
              key={step.value}
              data-testid="timeline-step"
              data-status={step.value}
              data-state={stepState(step.value, order.status)}
            >
              {step.label}
            </li>
          ))}
        </ol>
      )}

      <div className="order-actions">
        {canCancel(order.status) && (
          <button type="button" data-testid="order-cancel" onClick={() => changeStatus("cancelled")}>
            Cancel order
          </button>
        )}
        {next && (
          <button type="button" data-testid="order-advance" onClick={() => changeStatus(next)}>
            Demo: mark as {statusLabel(next)}
          </button>
        )}
        <button type="button" data-testid="order-buy-again" disabled={pending} onClick={buyAgain}>
          Buy again
        </button>
      </div>

      <ul className="order-items">
        {order.items.map((item) => (
          <li key={item.id} data-testid="order-item">
            <a href={`#/products/${item.id}`}>{item.title}</a> × {item.quantity}{" "}
            <span>{formatPrice(item.discountedTotal)}</span>
          </li>
        ))}
      </ul>
      <p>
        Shipping to {order.address.name}, {order.address.line1}, {order.address.city}, {order.address.state}{" "}
        {order.address.zip}
      </p>
      <OrderSummary pricing={order.pricing} />
    </section>
  );
}
