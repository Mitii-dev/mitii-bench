import { useAuth } from "../auth/AuthContext.jsx";
import { RequireAuth } from "./RequireAuth.jsx";

export function RequireAdmin({ children }) {
  return (
    <RequireAuth>
      <AdminOnly>{children}</AdminOnly>
    </RequireAuth>
  );
}

function AdminOnly({ children }) {
  const { user } = useAuth();
  if (user?.role !== "admin") {
    return (
      <p className="error" data-testid="admin-denied" role="alert">
        You need an admin account to manage products.
      </p>
    );
  }
  return children;
}
