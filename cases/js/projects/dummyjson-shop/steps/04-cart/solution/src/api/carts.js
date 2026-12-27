import client from "./client.js";

/** The user's cart, or null when they have none. */
export async function getUserCart(userId) {
  const { data } = await client.get(`/carts/user/${userId}`);
  return data.carts?.[0] ?? null;
}
