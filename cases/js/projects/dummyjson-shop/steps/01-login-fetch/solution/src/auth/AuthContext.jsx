import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { fetchMe, login as loginRequest } from "../api/auth.js";
import { clearAuth, readAuth, writeAuth } from "./storage.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [state, setState] = useState(() =>
    readAuth() ? { status: "loading", user: null } : { status: "anonymous", user: null },
  );

  useEffect(() => {
    const stored = readAuth();
    if (!stored) return undefined;
    let active = true;
    fetchMe(stored.accessToken)
      .then((user) => {
        if (active) setState({ status: "authenticated", user });
      })
      .catch((error) => {
        if (!active) return;
        if (error.status === 401) clearAuth();
        setState({ status: "anonymous", user: null });
      });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (username, password) => {
    const data = await loginRequest(username, password);
    writeAuth(data);
    const { accessToken, refreshToken, ...user } = data;
    setState({ status: "authenticated", user });
    return user;
  }, []);

  const logout = useCallback(() => {
    clearAuth();
    setState({ status: "anonymous", user: null });
  }, []);

  const value = useMemo(() => ({ ...state, login, logout }), [state, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
