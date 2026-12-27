import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getUserCart } from "../api/carts.js";
import { errorMessage } from "../api/client.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { clearCart, readCart, writeCart } from "./storage.js";

const CartContext = createContext(null);
const IDLE = { status: "idle", cart: null, error: null };

export function CartProvider({ children }) {
  const { status: authStatus, user } = useAuth();
  const userId = user?.id ?? null;
  const [state, setState] = useState(IDLE);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (authStatus === "anonymous") {
      clearCart();
      setState(IDLE);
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

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);
  const value = useMemo(() => ({ ...state, reload }), [state, reload]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
