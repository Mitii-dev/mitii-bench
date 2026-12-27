import { AuthProvider, useAuth } from "./auth/AuthContext.jsx";
import { CartProvider } from "./cart/CartContext.jsx";
import { CompareProvider, useCompare } from "./compare/CompareContext.jsx";
import { CartActionError } from "./components/CartActionError.jsx";
import { CartBadge } from "./components/CartBadge.jsx";
import { RequireAdmin } from "./components/RequireAdmin.jsx";
import { RequireAuth } from "./components/RequireAuth.jsx";
import { UserMenu } from "./components/UserMenu.jsx";
import { useRoute } from "./router.js";
import { AccountPage } from "./pages/AccountPage.jsx";
import { AdminProductsPage } from "./pages/AdminProductsPage.jsx";
import { CartPage } from "./pages/CartPage.jsx";
import { CheckoutPage } from "./pages/CheckoutPage.jsx";
import { ComparePage } from "./pages/ComparePage.jsx";
import { LoginPage } from "./pages/LoginPage.jsx";
import { NotFoundPage } from "./pages/NotFoundPage.jsx";
import { OrderConfirmationPage } from "./pages/OrderConfirmationPage.jsx";
import { OrderDetailPage } from "./pages/OrderDetailPage.jsx";
import { OrdersPage } from "./pages/OrdersPage.jsx";
import { ProductDetailPage } from "./pages/ProductDetailPage.jsx";
import { ProductsPage } from "./pages/ProductsPage.jsx";
import { WishlistPage } from "./pages/WishlistPage.jsx";
import { useWishlist, WishlistProvider } from "./wishlist/WishlistContext.jsx";
import "./styles.css";

function Page({ route }) {
  switch (route.name) {
    case "login":
      return <LoginPage />;
    case "products":
      return <ProductsPage />;
    case "product":
      return <ProductDetailPage id={route.params.id} />;
    case "cart":
      return (
        <RequireAuth>
          <CartPage />
        </RequireAuth>
      );
    case "wishlist":
      return <WishlistPage />;
    case "compare":
      return <ComparePage />;
    case "checkout":
      return (
        <RequireAuth>
          <CheckoutPage />
        </RequireAuth>
      );
    case "order-confirmation":
      return (
        <RequireAuth>
          <OrderConfirmationPage id={route.params.id} />
        </RequireAuth>
      );
    case "orders":
      return (
        <RequireAuth>
          <OrdersPage />
        </RequireAuth>
      );
    case "order":
      return (
        <RequireAuth>
          <OrderDetailPage key={route.params.id} id={route.params.id} />
        </RequireAuth>
      );
    case "admin-products":
      return (
        <RequireAdmin>
          <AdminProductsPage />
        </RequireAdmin>
      );
    case "account":
      return (
        <RequireAuth>
          <AccountPage />
        </RequireAuth>
      );
    default:
      return <NotFoundPage />;
  }
}

function WishlistLink() {
  const { items } = useWishlist();
  return (
    <a data-testid="nav-wishlist" href="#/wishlist">
      Wishlist{" "}
      <span className="badge" data-testid="wishlist-count">
        {items.length}
      </span>
    </a>
  );
}

function CompareLink() {
  const { ids } = useCompare();
  return (
    <a data-testid="nav-compare" href="#/compare">
      Compare{" "}
      <span className="badge" data-testid="compare-count">
        {ids.length}
      </span>
    </a>
  );
}

function CompareError() {
  const { error } = useCompare();
  if (!error) return null;
  return (
    <p className="error" data-testid="compare-error" role="alert">
      {error}
    </p>
  );
}

function AdminLink() {
  const { user } = useAuth();
  if (user?.role !== "admin") return null;
  return (
    <a data-testid="nav-admin" href="#/admin/products">
      Admin
    </a>
  );
}

function Shell() {
  const route = useRoute();

  return (
    <div className="shop">
      <header className="shop-header">
        <a className="brand" data-testid="brand" href="#/products">
          DummyJSON Shop
        </a>
        <nav className="shop-nav">
          <a data-testid="nav-products" href="#/products">
            Products
          </a>
          <WishlistLink />
          <CompareLink />
          <a data-testid="nav-cart" href="#/cart">
            Cart <CartBadge />
          </a>
          <a data-testid="nav-orders" href="#/orders">
            Orders
          </a>
          <a data-testid="nav-account" href="#/account">
            Account
          </a>
          <AdminLink />
        </nav>
        <div className="user-menu" data-testid="user-menu">
          <UserMenu />
        </div>
      </header>
      <main className="page" data-testid="page-content">
        <CartActionError />
        <CompareError />
        <Page route={route} />
      </main>
    </div>
  );
}

export function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <WishlistProvider>
          <CompareProvider>
            <Shell />
          </CompareProvider>
        </WishlistProvider>
      </CartProvider>
    </AuthProvider>
  );
}
