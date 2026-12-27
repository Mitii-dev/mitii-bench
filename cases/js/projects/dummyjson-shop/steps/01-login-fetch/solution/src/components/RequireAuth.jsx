import { useEffect } from "react";
import { useAuth } from "../auth/AuthContext.jsx";
import { navigate } from "../router.js";

export function RequireAuth({ children }) {
  const { status } = useAuth();

  useEffect(() => {
    if (status === "anonymous") navigate("/login", { replace: true });
  }, [status]);

  if (status === "loading") return <p className="muted" data-testid="auth-loading">Checking your session…</p>;
  if (status !== "authenticated") return null;
  return children;
}
