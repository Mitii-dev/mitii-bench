export const GUEST = "guest";
export const wishlistKey = (owner) => `shop:wishlist:${owner}`;

export function readWishlist(owner) {
  try {
    const list = JSON.parse(localStorage.getItem(wishlistKey(owner)) ?? "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function writeWishlist(owner, list) {
  if (list.length) localStorage.setItem(wishlistKey(owner), JSON.stringify(list));
  else localStorage.removeItem(wishlistKey(owner));
}

/** The fields kept for a saved product, so the wishlist page renders without the API. */
export const toWishlistItem = ({ id, title, price, thumbnail }) => ({ id, title, price, thumbnail });
