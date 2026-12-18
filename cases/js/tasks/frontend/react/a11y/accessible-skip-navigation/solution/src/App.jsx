export function App() {
  return (
    <>
      <style>
        {`
          .skip-link {
            position: absolute;
            top: -4rem;
            left: 1rem;
            z-index: 1000;
            padding: 0.75rem 1rem;
            background: #111827;
            color: #ffffff;
            text-decoration: none;
            border-radius: 0.25rem;
          }

          .skip-link:focus-visible {
            top: 1rem;
          }

          .skip-link:focus-visible {
            outline: 3px solid #2563eb;
            outline-offset: 3px;
          }
        `}
      </style>

      <a className="skip-link" role="link" href="#main-content">
        Skip to main content
      </a>

      <header>
        <nav aria-label="Main navigation">
          <a href="#home">Home</a>
          <a href="#about">About</a>
          <a href="#contact">Contact</a>
        </nav>
      </header>

      <main id="main-content" tabIndex={-1}>
        <h1>Main Content</h1>
        <p>
          This is the main content of the page. Keyboard users can skip the
          navigation and move directly here.
        </p>
      </main>
    </>
  );
}
