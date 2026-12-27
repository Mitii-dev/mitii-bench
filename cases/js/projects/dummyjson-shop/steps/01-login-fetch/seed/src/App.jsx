import { useRoute } from "./router.js";
import { CartPage } from "./pages/CartPage.jsx";
import { LoginPage } from "./pages/LoginPage.jsx";
import { NotFoundPage } from "./pages/NotFoundPage.jsx";
import { ProductDetailPage } from "./pages/ProductDetailPage.jsx";
import { ProductsPage } from "./pages/ProductsPage.jsx";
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
      return <CartPage />;
    default:
      return <NotFoundPage />;
  }
}

export function App() {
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
          <a data-testid="nav-cart" href="#/cart">
            Cart
          </a>
        </nav>
        <div className="user-menu" data-testid="user-menu">
          <a data-testid="login-link" href="#/login">
            Log in
          </a>
        </div>
      </header>
      <main className="page" data-testid="page-content">
        <Page route={route} />
      </main>
    </div>
  );
}
