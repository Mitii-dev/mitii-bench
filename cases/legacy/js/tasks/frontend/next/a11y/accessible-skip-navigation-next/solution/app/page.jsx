import React from "react";

export default function Page() {
  return (
    <>
      <style>{`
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

        .skip-link:focus {
            outline: 3px solid #2563eb;
            outline-offset: 3px;
          }
      `}</style>

      <a className="skip-link" href="#main-content">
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
          Keyboard users can bypass the navigation and move directly to the main
          content.
        </p>
      </main>
    </>
  );
}
