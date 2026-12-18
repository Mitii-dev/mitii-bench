"use client";

import { useState } from "react";

function getSearchId(query) {
  return query.toLowerCase().replace(/\s+/g, "-");
}

export default function Page() {
  const [query, setQuery] = useState("");
  const [history, setHistory] = useState([]);

  function addSearch(event) {
    event.preventDefault();

    const search = query.trim();
    if (!search) return;

    setHistory((current) => {
      if (current[current.length - 1] === search) {
        return current;
      }

      return [...current, search];
    });

    setQuery("");
  }

  function removeSearch(search) {
    setHistory((current) => current.filter((item) => item !== search));
  }

  function clearHistory() {
    setHistory([]);
  }

  return (
    <main style={{ maxWidth: "600px", margin: "2rem auto", padding: "1rem" }}>
      <h1>Recent Search History</h1>

      <form onSubmit={addSearch}>
        <input
          data-testid="search-input"
          type="text"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Enter a search term"
        />

        <button type="submit" data-testid="add-search">
          Add Search
        </button>
      </form>

      <section data-testid="search-history">
        <h2>Recent Searches</h2>

        {history.map((search) => {
          const id = getSearchId(search);

          return (
            <div key={search} data-testid={`recent-search-${id}`}>
              <span>{search}</span>

              <button
                type="button"
                data-testid={`remove-search-${id}`}
                onClick={() => removeSearch(search)}
              >
                Remove
              </button>
            </div>
          );
        })}
      </section>

      <button
        type="button"
        data-testid="clear-history"
        onClick={clearHistory}
        disabled={history.length === 0}
      >
        Clear History
      </button>
    </main>
  );
}
