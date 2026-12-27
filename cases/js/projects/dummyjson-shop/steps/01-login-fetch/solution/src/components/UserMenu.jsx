import { useAuth } from "../auth/AuthContext.jsx";
import { navigate } from "../router.js";

export function UserMenu() {
  const { status, user, logout } = useAuth();

  if (status === "loading") return <span className="muted">…</span>;
  if (status !== "authenticated") {
    return (
      <a data-testid="login-link" href="#/login">
        Log in
      </a>
    );
  }
  return (
    <>
      <span data-testid="user-name">Hi, {user.firstName}</span>
      <button
        type="button"
        data-testid="logout-button"
        onClick={() => {
          logout();
          navigate("/login");
        }}
      >
        Log out
      </button>
    </>
  );
}
