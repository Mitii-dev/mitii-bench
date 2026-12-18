"use client";

import { useState } from "react";

const articles = [
  { id: "article-1", title: "Article 1" },
  { id: "article-2", title: "Article 2" },
  { id: "article-3", title: "Article 3" },
];

export default function HomePage() {
  const [bookmarks, setBookmarks] = useState([]);

  function addBookmark(article) {
    setBookmarks((current) => {
      if (current.some((item) => item.id === article.id)) {
        return current;
      }

      return [...current, article];
    });
  }

  function removeBookmark(id) {
    setBookmarks((current) => current.filter((item) => item.id !== id));
  }

  return (
    <main style={{ maxWidth: "600px", margin: "2rem auto", padding: "1rem" }}>
      <h1>Bookmark Manager</h1>

      <section data-testid="bookmark-catalog">
        <h2>Articles</h2>

        {articles.map((article) => (
          <div key={article.id}>
            <span>{article.title}</span>
            <button
              type="button"
              data-testid={`add-bookmark-${article.id}`}
              onClick={() => addBookmark(article)}
            >
              Add Bookmark
            </button>
          </div>
        ))}
      </section>

      <section data-testid="saved-bookmarks">
        <h2>Saved Bookmarks</h2>

        {bookmarks.map((article) => (
          <div key={article.id} data-testid={`bookmark-${article.id}`}>
            <span>{article.title}</span>
            <button
              type="button"
              data-testid={`remove-bookmark-${article.id}`}
              onClick={() => removeBookmark(article.id)}
            >
              Remove Bookmark
            </button>
          </div>
        ))}
      </section>

      <p>
        Bookmark Count:{" "}
        <span data-testid="bookmark-count">{bookmarks.length}</span>
      </p>
    </main>
  );
}
