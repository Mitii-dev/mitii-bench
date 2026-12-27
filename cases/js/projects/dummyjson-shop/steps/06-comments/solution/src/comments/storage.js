export const commentsKey = (productId) => `shop:comments:${productId}`;

export function readComments(productId) {
  try {
    const parsed = JSON.parse(localStorage.getItem(commentsKey(productId)) ?? "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeComments(productId, comments) {
  localStorage.setItem(commentsKey(productId), JSON.stringify(comments));
}
