import { useAuth } from "../auth/AuthContext.jsx";
import { OrderSummary } from "../components/OrderSummary.jsx";
import { findOrder } from "../orders/storage.js";

export function OrderConfirmationPage({ id }) {
  const { user } = useAuth();
  const order = findOrder(user.id, id);

  if (!order) {
    return (
      <p className="error" data-testid="order-not-found">
        Order not found.
      </p>
    );
  }
  return (
    <section data-testid="order-confirmation">
      <h1>Thank you for your order!</h1>
      <p>
        Order number <strong data-testid="confirmation-order-id">{order.id}</strong>
      </p>
      <p>
        Shipping to {order.address.name}, {order.address.city} ({order.delivery} delivery)
      </p>
      <OrderSummary pricing={order.pricing} />
      <a data-testid="confirmation-view-order" href={`#/orders/${order.id}`}>
        View order
      </a>{" "}
      <a href="#/products">Continue shopping</a>
    </section>
  );
}
