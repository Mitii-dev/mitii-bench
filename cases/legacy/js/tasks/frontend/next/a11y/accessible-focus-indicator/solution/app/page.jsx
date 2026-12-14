import React from "react";
import "./focus.css";

export default function HomePage() {
  return (
    <main style={{ padding: "2rem" }}>
      <h1>Focus Indicator Demo</h1>

      <nav>
        <a href="#home">Home</a>
      </nav>

      <section style={{ marginTop: "2rem" }}>
        <button type="button">Continue</button>
      </section>
    </main>
  );
}
