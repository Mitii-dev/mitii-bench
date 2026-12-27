import { readOrders } from "../orders/storage.js";

export const reviewsKey = (productId) => `shop:reviews:${productId}`;

export function readReviews(productId) {
  try {
    const list = JSON.parse(localStorage.getItem(reviewsKey(productId)) ?? "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function writeReviews(productId, reviews) {
  if (reviews.length) localStorage.setItem(reviewsKey(productId), JSON.stringify(reviews));
  else localStorage.removeItem(reviewsKey(productId));
}

/** A purchase counts once an order containing the product has been delivered. */
export function hasDeliveredPurchase(userId, productId) {
  return readOrders(userId).some(
    (order) => order.status === "delivered" && order.items.some((item) => Number(item.id) === Number(productId)),
  );
}

export const MIN_REVIEW_LENGTH = 10;

export function validateReview({ rating, body }) {
  if (!(rating >= 1 && rating <= 5)) return "Choose a rating from 1 to 5 stars.";
  if (body.trim().length < MIN_REVIEW_LENGTH) return `Write at least ${MIN_REVIEW_LENGTH} characters.`;
  return null;
}
