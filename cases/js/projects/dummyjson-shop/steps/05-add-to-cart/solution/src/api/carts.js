import client from "./client.js";

/** The user's cart, or null when they have none. */
export async function getUserCart(userId) {
  const { data } = await client.get(`/carts/user/${userId}`);
  return data.carts?.[0] ?? null;
}

/**
 * Replace the cart's lines. DummyJSON never saves writes, so `merge: true` would merge into
 * the original server cart; sending the full list keeps the response in sync with the UI.
 */
export async function replaceCartLines(cartId, lines) {
  const { data } = await client.put(`/carts/${cartId}`, { merge: false, products: lines });
  return data;
}

export async function createCart(userId, lines) {
  const { data } = await client.post("/carts/add", { userId, products: lines });
  return data;
}
