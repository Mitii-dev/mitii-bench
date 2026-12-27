import client from "./client.js";

/** DummyJSON comments belong to posts; the shop uses the product id as `postId`. */
export async function addComment({ body, productId, userId }) {
  const { data } = await client.post("/comments/add", { body, postId: Number(productId), userId });
  return data;
}
