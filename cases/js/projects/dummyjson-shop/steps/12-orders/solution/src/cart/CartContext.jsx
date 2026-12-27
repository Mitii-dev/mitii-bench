import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { createCart, getUserCart, replaceCartLines } from "../api/carts.js";
import { errorMessage } from "../api/client.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { navigate } from "../router.js";
import { clearCart, readCart, writeCart } from "./storage.js";

const CartContext = createContext(null);
const IDLE = { status: "idle", cart: null, error: null };

const linesOf = (cart) => (cart?.products ?? []).map((p) => ({ id: p.id, quantity: p.quantity }));

export function CartProvider({ children }) {
  const { status: authStatus, user } = useAuth();
  const userId = user?.id ?? null;
  const [state, setState] = useState(IDLE);
  const [reloadKey, setReloadKey] = useState(0);
  const [pending, setPending] = useState(false);
  const [actionError, setActionError] = useState(null);
  const cartRef = useRef(null);
  cartRef.current = state.cart;

  useEffect(() => {
    if (authStatus === "anonymous") {
      clearCart();
      setState(IDLE);
      setActionError(null);
      return undefined;
    }
    if (authStatus !== "authenticated") return undefined;

    const stored = readCart();
    if (reloadKey === 0 && stored && stored.userId === userId) {
      setState({ status: "ready", cart: stored, error: null });
      return undefined;
    }

    let active = true;
    setState((prev) => ({ ...prev, status: "loading", error: null }));
    getUserCart(userId)
      .then((cart) => {
        if (!active) return;
        writeCart(cart);
        setState({ status: "ready", cart, error: null });
      })
      .catch((error) => {
        if (active) setState({ status: "error", cart: null, error: errorMessage(error, "Could not load your cart") });
      });
    return () => {
      active = false;
    };
  }, [authStatus, userId, reloadKey]);

  const commit = useCallback(
    async (nextLines) => {
      const previous = cartRef.current;
      setPending(true);
      setActionError(null);
      try {
        const cart = previous ? await replaceCartLines(previous.id, nextLines) : await createCart(userId, nextLines);
        writeCart(cart);
        setState({ status: "ready", cart, error: null });
        return true;
      } catch (error) {
        writeCart(previous);
        setState((prev) => ({ ...prev, cart: previous }));
        setActionError(errorMessage(error, "Could not update your cart"));
        return false;
      } finally {
        setPending(false);
      }
    },
    [userId],
  );

  const addItem = useCallback(
    (productId) => {
      if (authStatus !== "authenticated") {
        navigate("/login");
        return Promise.resolve(false);
      }
      const lines = linesOf(cartRef.current);
      const existing = lines.find((l) => l.id === productId);
      if (existing) existing.quantity += 1;
      else lines.push({ id: productId, quantity: 1 });
      return commit(lines);
    },
    [authStatus, commit],
  );

  const setQuantity = useCallback(
    (productId, quantity) =>
      commit(linesOf(cartRef.current).map((l) => (l.id === productId ? { ...l, quantity: Math.max(1, quantity) } : l))),
    [commit],
  );

  const removeItem = useCallback(
    (productId) => commit(linesOf(cartRef.current).filter((l) => l.id !== productId)),
    [commit],
  );

  /** Adds several `{ id, quantity }` lines (e.g. buy again) in one update. */
  const addLines = useCallback(
    (extra) => {
      const lines = linesOf(cartRef.current);
      for (const { id, quantity } of extra) {
        const existing = lines.find((l) => l.id === id);
        if (existing) existing.quantity += quantity;
        else lines.push({ id, quantity });
      }
      return commit(lines);
    },
    [commit],
  );

  /** Checkout: PUT an empty line list so the empty cart is what we keep locally. */
  const emptyCart = useCallback(() => commit([]), [commit]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);
  const dismissError = useCallback(() => setActionError(null), []);

  const value = useMemo(
    () => ({ ...state, pending, actionError, reload, addItem, addLines, setQuantity, removeItem, emptyCart, dismissError }),
    [state, pending, actionError, reload, addItem, addLines, setQuantity, removeItem, emptyCart, dismissError],
  );
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
