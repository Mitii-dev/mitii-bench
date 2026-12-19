import React, { useState, useRef } from "react";
import { DATA } from "../src/dataset.js";
import "./app.css";

const HISTORY_KEY = "recentSearchHistory";
const MAX_HISTORY = 5;
const MAX_SUGGESTIONS = 8;

const normalizeQuery = (query) =>
  query.trim().toLowerCase().replace(/\s+/g, "-").replace(/\./g, "-");

const normalizeResourceName = (name) => name.toLowerCase().replace(/\s+/g, "-");

const getHistory = () => {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];
  } catch {
    return [];
  }
};

const formatTimestamp = (timestamp) => {
  const date = new Date(timestamp);
  const now = new Date();

  const time = date.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });

  const isToday = date.toDateString() === now.toDateString();

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  const isYesterday = date.toDateString() === yesterday.toDateString();

  if (isToday) return `Today, ${time}`;
  if (isYesterday) return `Yesterday, ${time}`;

  return `${date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  })}, ${time}`;
};

const Highlight = ({ text, query }) => {
  if (!query) return text;

  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`(${escaped})`, "gi");

  return String(text)
    .split(regex)
    .map((part, index) =>
      regex.test(part) ? <mark key={index}>{part}</mark> : part,
    );
};

export function App() {
  const [query, setQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [results, setResults] = useState([]);
  const [history, setHistory] = useState(getHistory);
  const [activeSuggestion, setActiveSuggestion] = useState(-1);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [category, setCategory] = useState("All");
  const [sortBy, setSortBy] = useState("relevance");

  const inputRef = useRef(null);

  const categories = ["All", ...new Set(DATA.map((item) => item.category))];

  // Autocomplete matches resource names only.
  const suggestions = query.trim()
    ? DATA.filter((item) =>
        item.name.toLowerCase().includes(query.trim().toLowerCase()),
      ).slice(0, MAX_SUGGESTIONS)
    : [];

  // Search across name, category, description, and keywords.
  const searchDataset = (searchQuery) => {
    const term = searchQuery.trim().toLowerCase();

    if (!term) return [];

    return DATA.map((item) => {
      const name = item.name.toLowerCase();
      const itemCategory = item.category.toLowerCase();
      const description = item.description.toLowerCase();
      const keywords = item.keywords.join(" ").toLowerCase();

      const matches =
        name.includes(term) ||
        itemCategory.includes(term) ||
        description.includes(term) ||
        keywords.includes(term);

      if (!matches) return null;

      // Simple relevance ranking.
      let score = 0;

      if (name === term) score += 100;
      else if (name.includes(term)) score += 50;

      if (itemCategory.includes(term)) score += 20;
      if (description.includes(term)) score += 10;
      if (keywords.includes(term)) score += 5;

      return { ...item, score };
    })
      .filter(Boolean)
      .sort((a, b) => b.score - a.score);
  };

  // Submit a search and update recent history.
  const performSearch = (searchQuery) => {
    const trimmedQuery = searchQuery.trim();

    if (!trimmedQuery) return;

    setQuery(trimmedQuery);
    setSubmittedQuery(trimmedQuery);
    setResults(searchDataset(trimmedQuery));
    setShowSuggestions(false);
    setActiveSuggestion(-1);

    const timestamp = Date.now();

    const updatedHistory = [
      {
        query: trimmedQuery,
        timestamp,
      },
      ...getHistory().filter(
        (item) => item.query.toLowerCase() !== trimmedQuery.toLowerCase(),
      ),
    ].slice(0, MAX_HISTORY);

    setHistory(updatedHistory);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updatedHistory));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    performSearch(query);
  };

  // Keyboard navigation for autocomplete.
  const handleKeyDown = (event) => {
    if (!showSuggestions || suggestions.length === 0) {
      if (event.key === "Enter") {
        event.preventDefault();
        performSearch(query);
      }
      return;
    }

    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        setActiveSuggestion((previous) =>
          previous < suggestions.length - 1 ? previous + 1 : 0,
        );
        break;

      case "ArrowUp":
        event.preventDefault();
        setActiveSuggestion((previous) =>
          previous > 0 ? previous - 1 : suggestions.length - 1,
        );
        break;

      case "Enter":
        event.preventDefault();

        if (activeSuggestion >= 0) {
          performSearch(suggestions[activeSuggestion].name);
        } else {
          performSearch(query);
        }
        break;

      case "Escape":
        event.preventDefault();
        setShowSuggestions(false);
        setActiveSuggestion(-1);
        break;

      default:
        break;
    }
  };

  // Remove a single history entry.
  const removeHistory = (searchQuery) => {
    const updatedHistory = history.filter(
      (item) => normalizeQuery(item.query) !== searchQuery,
    );

    setHistory(updatedHistory);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updatedHistory));
  };

  // Clear all history.
  const clearHistory = () => {
    setHistory([]);
    localStorage.removeItem(HISTORY_KEY);
  };

  // Category filtering and sorting.
  const displayedResults = results
    .filter((item) => category === "All" || item.category === category)
    .sort((a, b) => {
      if (sortBy === "name") {
        return a.name.localeCompare(b.name);
      }

      return b.score - a.score;
    });

  return (
    <div className="search-app">
      <h1>Resource Search</h1>

      <form onSubmit={handleSubmit} className="search-form">
        <div className="autocomplete">
          <input
            ref={inputRef}
            data-testid="search-input"
            type="text"
            value={query}
            placeholder="Search resources..."
            autoComplete="off"
            onChange={(event) => {
              setQuery(event.target.value);
              setShowSuggestions(true);
              setActiveSuggestion(-1);
            }}
            onFocus={() => setShowSuggestions(true)}
            onKeyDown={handleKeyDown}
          />

          {showSuggestions && suggestions.length > 0 && (
            <ul className="suggestions">
              {suggestions.map((item, index) => (
                <li
                  key={item.id}
                  className={activeSuggestion === index ? "active" : ""}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => performSearch(item.name)}
                >
                  {item.name}
                </li>
              ))}
            </ul>
          )}
        </div>

        <button data-testid="add-search" type="submit">
          Search
        </button>
      </form>

      <section data-testid="search-results">
        <h2>Search Results</h2>

        {submittedQuery && (
          <>
            <div className="filters">
              <label>
                Category:
                <select
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                >
                  {categories.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Sort:
                <select
                  value={sortBy}
                  onChange={(event) => setSortBy(event.target.value)}
                >
                  <option value="relevance">Relevance</option>
                  <option value="name">Name</option>
                </select>
              </label>
            </div>

            {displayedResults.length > 0 ? (
              <>
                <p data-testid="result-count">
                  {displayedResults.length} results found
                </p>

                <div className="results-list">
                  {displayedResults.map((item) => (
                    <article
                      key={item.id}
                      data-testid={`search-result-${normalizeResourceName(
                        item.name,
                      )}`}
                      className="result-item"
                    >
                      <h3>
                        <Highlight text={item.name} query={submittedQuery} />
                      </h3>

                      <p>
                        <strong>Category:</strong> {item.category}
                      </p>

                      <p>
                        <Highlight
                          text={item.description}
                          query={submittedQuery}
                        />
                      </p>

                      <p>
                        <strong>Keywords:</strong> {item.keywords.join(", ")}
                      </p>
                    </article>
                  ))}
                </div>
              </>
            ) : (
              <p>No results found</p>
            )}
          </>
        )}
      </section>

      <section data-testid="search-history">
        <h2>Recent Searches</h2>

        {history.length > 0 ? (
          <>
            <ul className="history-list">
              {history.map((item) => {
                const normalized = normalizeQuery(item.query);

                return (
                  <li
                    key={normalized}
                    data-testid={`recent-search-${normalized}`}
                    className="history-item"
                    onClick={() => performSearch(item.query)}
                  >
                    <button type="button">{item.query}</button>

                    <span>{formatTimestamp(item.timestamp)}</span>

                    <button
                      type="button"
                      data-testid={`remove-search-${normalized}`}
                      aria-label={`Remove ${item.query}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        removeHistory(normalized);
                      }}
                    >
                      Remove
                    </button>
                  </li>
                );
              })}
            </ul>

            <button
              type="button"
              data-testid="clear-history"
              onClick={clearHistory}
            >
              Clear History
            </button>
          </>
        ) : (
          <p>No recent searches</p>
        )}
      </section>
    </div>
  );
}
