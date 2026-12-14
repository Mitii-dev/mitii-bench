export function App() {
  return (
    <div className="app">
      <header className="header">
        <strong className="brand">Trail Journal</strong>
      </header>

      <main data-testid="page-content">
        <h1 data-testid="page-title">Explore the Outdoors</h1>

        <section>
          <h2 data-testid="destinations-heading">Destinations</h2>
          <h3 data-testid="mountain-trails-heading">Mountain Trails</h3>
          <p>Discover hiking routes across the mountains.</p>
        </section>

        <section>
          <h2 data-testid="travel-planning-heading">Travel Planning</h2>
          <h3 data-testid="when-to-go-heading">When to Go</h3>
          <p>Choose the right season for your next adventure.</p>
        </section>
      </main>

      <footer className="footer">
        <p>Trail Journal</p>
      </footer>
    </div>
  );
}
