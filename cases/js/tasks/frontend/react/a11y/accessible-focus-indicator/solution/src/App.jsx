import "./App.css";

export function App() {
  return (
    <div className="app">
      <header className="header">
        <strong className="brand">BenchApp</strong>
        <nav className="nav">
          <a href="/">Home</a>
        </nav>
      </header>

      <main>
        <h1>Welcome</h1>
        <p>Small UI fixture for mitii-bench cases.</p>
        <button type="button">Continue</button>
      </main>

      <footer className="footer" />
    </div>
  );
}
