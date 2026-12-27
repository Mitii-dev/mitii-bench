import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { withProfile } from "../account/profile.js";
import { fetchMe, login as loginRequest } from "../api/auth.js";
import { onUnauthorized } from "../api/client.js";
import { clearAuth, readAuth, writeAuth } from "./storage.js";

const AuthContext = createContext(null);
const ANONYMOUS = { status: "anonymous", user: null };

export function AuthProvider({ children }) {
  const [state, setState] = useState(() => (readAuth() ? { status: "loading", user: null } : ANONYMOUS));

  useEffect(() => onUnauthorized(() => setState(ANONYMOUS)), []);

  useEffect(() => {
    if (!readAuth()) return undefined;
    let active = true;
    fetchMe()
      .then((user) => {
        if (active) setState({ status: "authenticated", user: withProfile(user) });
      })
      .catch((error) => {
        if (!active) return;
        if (error.status === 401) clearAuth();
        setState(ANONYMOUS);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (username, password) => {
    const data = await loginRequest(username, password);
    writeAuth(data);
    const { accessToken, refreshToken, ...basic } = data;
    // The login response has no `role`; the full profile from /auth/me does.
    const user = withProfile(await fetchMe().catch(() => basic));
    setState({ status: "authenticated", user });
    return user;
  }, []);

  const logout = useCallback(() => {
    clearAuth();
    setState(ANONYMOUS);
  }, []);

  /** Profile edits saved on the account page (name in the header, etc.). */
  const updateUser = useCallback((fields) => {
    setState((prev) => (prev.user ? { ...prev, user: { ...prev.user, ...fields } } : prev));
  }, []);

  const value = useMemo(() => ({ ...state, login, logout, updateUser }), [state, login, logout, updateUser]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
