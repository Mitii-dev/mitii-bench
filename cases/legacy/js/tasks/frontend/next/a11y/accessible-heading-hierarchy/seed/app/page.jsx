import React from "react";

export default function HomePage() {
  return (
    <div>
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "1rem 1.5rem",
          borderBottom: "1px solid #ddd",
        }}
      >
        <strong>Trail Journal</strong>
      </header>

      <main style={{ padding: "2rem 1.5rem" }}>
        <h1>Explore the Outdoors</h1>

        <section>
          <h3>Destinations</h3>

          <section>
            <h4>Mountain Trails</h4>
            <p>Discover hiking routes across the mountains.</p>
          </section>
        </section>

        <section>
          <h2>Travel Planning</h2>

          <section>
            <h4>When to Go</h4>
            <p>Choose the right season for your next adventure.</p>
          </section>
        </section>
      </main>

      <footer
        style={{
          display: "flex",
          gap: "1rem",
          padding: "1rem 1.5rem",
          borderTop: "1px solid #ddd",
        }}
      >
        <p>Trail Journal</p>
      </footer>
    </div>
  );
}
