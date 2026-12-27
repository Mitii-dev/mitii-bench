import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../auth/AuthContext.jsx";
import { GUEST, readWishlist, toWishlistItem, writeWishlist } from "./storage.js";

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const { status, user } = useAuth();
  const owner = status === "authenticated" ? String(user.id) : status === "anonymous" ? GUEST : null;
  const [items, setItems] = useState([]);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  useEffect(() => {
    if (!owner) {
      setItems([]);
      return;
    }
    let list = readWishlist(owner);
    if (owner !== GUEST) {
      const guest = readWishlist(GUEST);
      if (guest.length) {
        const saved = new Set(list.map((p) => p.id));
        list = [...list, ...guest.filter((p) => !saved.has(p.id))];
        writeWishlist(owner, list);
        writeWishlist(GUEST, []);
      }
    }
    setItems(list);
  }, [owner]);

  const save = useCallback(
    (next) => {
      if (!owner) return;
      writeWishlist(owner, next);
      setItems(next);
    },
    [owner],
  );

  const has = useCallback((id) => items.some((p) => p.id === id), [items]);

  const remove = useCallback((id) => save(itemsRef.current.filter((p) => p.id !== id)), [save]);

  const toggle = useCallback(
    (product) => {
      const list = itemsRef.current;
      if (list.some((p) => p.id === product.id)) save(list.filter((p) => p.id !== product.id));
      else save([...list, toWishlistItem(product)]);
    },
    [save],
  );

  const value = useMemo(() => ({ items, has, toggle, remove }), [items, has, toggle, remove]);
  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error("useWishlist must be used inside <WishlistProvider>");
  return ctx;
}
