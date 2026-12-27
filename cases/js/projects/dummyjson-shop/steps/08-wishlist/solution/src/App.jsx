import { AuthProvider } from "./auth/AuthContext.jsx";
import { CartProvider } from "./cart/CartContext.jsx";
import { CartActionError } from "./components/CartActionError.jsx";
import { CartBadge } from "./components/CartBadge.jsx";
import { RequireAuth } from "./components/RequireAuth.jsx";
import { UserMenu } from "./components/UserMenu.jsx";
import { useRoute } from "./router.js";
import { CartPage } from "./pages/CartPage.jsx";
import { LoginPage } from "./pages/LoginPage.jsx";
import { NotFoundPage } from "./pages/NotFoundPage.jsx";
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
          <a data-testid="nav-cart" href="#/cart">
            Cart <CartBadge />
          </a>
        </nav>
        <div className="user-menu" data-testid="user-menu">
          <UserMenu />
        </div>
      </header>
      <main className="page" data-testid="page-content">
        <CartActionError />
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
          <Shell />
        </WishlistProvider>
      </CartProvider>
    </AuthProvider>
  );
}
