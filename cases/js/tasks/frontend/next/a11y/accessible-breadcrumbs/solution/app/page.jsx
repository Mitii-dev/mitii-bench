export default function Page() {
  return (
    <main className="app">
      <h1>Product Details</h1>

      <nav aria-label="Breadcrumb navigation">
        <ol>
          <li>
            <a href="/">Home</a>
          </li>
          <li>
            <a href="/products">Products</a>
          </li>
          <li>
            <span aria-current="page">Product Details</span>
          </li>
        </ol>
      </nav>

      <p>View product information and specifications.</p>
    </main>
  );
}
