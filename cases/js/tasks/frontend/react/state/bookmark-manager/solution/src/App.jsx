import React, { useMemo, useState } from "react";
import { sampleBookmarks } from "../src/bookmark.js";
import "./App.css";

const normalizeTag = (tag) =>
  tag
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const normalizeBookmarkName = (name) =>
  name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const normalizeUrl = (url) => {
  try {
    const parsed = new URL(url.trim());
    parsed.hash = "";
    return `${parsed.protocol}//${parsed.host}${parsed.pathname.replace(/\/+$/, "")}${parsed.search}`.toLowerCase();
  } catch {
    return url.trim().toLowerCase();
  }
};

const isHttpUrl = (value) => {
  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};

const emptyForm = {
  title: "",
  url: "",
  description: "",
  tags: "",
};

export function App() {
  const [bookmarks, setBookmarks] = useState(() =>
    sampleBookmarks.map((item) => ({
      ...item,
      tags: [...item.tags],
    })),
  );

  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [errors, setErrors] = useState({});
  const [validationMessage, setValidationMessage] = useState("");

  const [search, setSearch] = useState("");
  const [activeTag, setActiveTag] = useState("all");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [sort, setSort] = useState("newest");

  const [deleteTarget, setDeleteTarget] = useState(null);

  const allTags = useMemo(
    () =>
      [...new Set(bookmarks.flatMap((bookmark) => bookmark.tags))].sort(
        (a, b) => a.localeCompare(b),
      ),
    [bookmarks],
  );

  const visibleBookmarks = useMemo(() => {
    const query = search.trim().toLowerCase();

    const filtered = bookmarks.filter((bookmark) => {
      const matchesSearch = [
        bookmark.title,
        bookmark.url,
        bookmark.description,
      ].some((value) => value.toLowerCase().includes(query));

      const matchesTag =
        activeTag === "all" || bookmark.tags.includes(activeTag);

      const matchesFavorite = !favoritesOnly || bookmark.favorite;

      return matchesSearch && matchesTag && matchesFavorite;
    });

    return filtered.sort((a, b) => {
      if (sort === "oldest") {
        return new Date(a.createdAt) - new Date(b.createdAt);
      }

      if (sort === "title") {
        return a.title.localeCompare(b.title);
      }

      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  }, [bookmarks, search, activeTag, favoritesOnly, sort]);

  const updateForm = (field, value) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setErrors({});
    setValidationMessage("");
  };

  const validate = () => {
    const nextErrors = {};

    if (!form.title.trim()) {
      nextErrors.title = "Title is required.";
    }

    if (!form.url.trim()) {
      nextErrors.url = "URL is required.";
    } else if (!isHttpUrl(form.url)) {
      nextErrors.url = "Enter a valid HTTP or HTTPS URL.";
    }

    if (form.url.trim() && isHttpUrl(form.url)) {
      const normalized = normalizeUrl(form.url);

      const duplicate = bookmarks.find(
        (bookmark) =>
          normalizeUrl(bookmark.url) === normalized &&
          bookmark.id !== editingId,
      );

      if (duplicate) {
        nextErrors.duplicateUrl = "A bookmark with this URL already exists.";
      }
    }

    setErrors(nextErrors);

    return Object.keys(nextErrors).length === 0;
  };

  const saveBookmark = (event) => {
    event.preventDefault();

    setValidationMessage("");

    if (!validate()) {
      setValidationMessage("Please correct the highlighted fields.");
      return;
    }

    const tags = [
      ...new Set(
        form.tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
      ),
    ];

    if (editingId) {
      setBookmarks((current) =>
        current.map((bookmark) =>
          bookmark.id === editingId
            ? {
                ...bookmark,
                title: form.title.trim(),
                url: form.url.trim(),
                description: form.description.trim(),
                tags,
              }
            : bookmark,
        ),
      );
    } else {
      const newBookmark = {
        id: `bookmark-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: form.title.trim(),
        url: form.url.trim(),
        description: form.description.trim(),
        tags,
        favorite: false,
        createdAt: new Date().toISOString(),
      };

      setBookmarks((current) => [newBookmark, ...current]);
    }

    resetForm();
  };

  const startEdit = (bookmark) => {
    setEditingId(bookmark.id);

    setForm({
      title: bookmark.title,
      url: bookmark.url,
      description: bookmark.description,
      tags: bookmark.tags.join(", "),
    });

    setErrors({});
    setValidationMessage("");
  };

  const toggleFavorite = (id) => {
    setBookmarks((current) =>
      current.map((bookmark) =>
        bookmark.id === id
          ? {
              ...bookmark,
              favorite: !bookmark.favorite,
            }
          : bookmark,
      ),
    );
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;

    setBookmarks((current) =>
      current.filter((bookmark) => bookmark.id !== deleteTarget.id),
    );

    if (editingId === deleteTarget.id) {
      resetForm();
    }

    setDeleteTarget(null);
  };

  const nameTestId = (bookmark, prefix) =>
    `${prefix}-${normalizeBookmarkName(bookmark.title)}`;

  return (
    <main className="app-shell">
      <header className="page-header">
        <div>
          <p className="eyebrow">PERSONAL WORKSPACE</p>
          <h1>Bookmark Manager</h1>
          <p className="subtitle">
            Keep your favorite resources organized and easy to find.
          </p>
        </div>
      </header>

      {/* Dashboard */}
      <section
        className="dashboard"
        data-testid="dashboard"
        aria-label="Bookmark dashboard"
      >
        <article className="stat-card">
          <span>Total bookmarks</span>
          <strong data-testid="bookmark-count">{bookmarks.length}</strong>
        </article>

        <article className="stat-card">
          <span>Favorites</span>
          <strong data-testid="favorite-count">
            {bookmarks.filter((bookmark) => bookmark.favorite).length}
          </strong>
        </article>

        <article className="stat-card">
          <span>Unique tags</span>
          <strong data-testid="tag-count">{allTags.length}</strong>
        </article>
      </section>

      {/* Add / Edit Form */}
      <section className="form-panel">
        <div className="section-heading">
          <div>
            <p className="eyebrow">
              {editingId ? "UPDATE RESOURCE" : "SAVE A RESOURCE"}
            </p>

            <h2>{editingId ? "Edit bookmark" : "Add bookmark"}</h2>
          </div>

          <span className="mode-pill" data-testid="form-mode">
            {editingId ? "Editing" : "Create"}
          </span>
        </div>

        <form
          data-testid={editingId ? "edit-bookmark-form" : "bookmark-form"}
          onSubmit={saveBookmark}
          noValidate
        >
          {editingId && (
            <input
              type="hidden"
              data-testid="editing-bookmark-id"
              value={editingId}
              readOnly
            />
          )}

          <div className="form-grid">
            <label className="field">
              <span>
                Title <b>*</b>
              </span>

              <input
                data-testid="bookmark-title"
                aria-label="Bookmark title"
                value={form.title}
                onChange={(event) => updateForm("title", event.target.value)}
                aria-invalid={Boolean(errors.title)}
              />

              {errors.title && (
                <small className="error" data-testid="title-error">
                  {errors.title}
                </small>
              )}
            </label>

            <label className="field">
              <span>
                URL <b>*</b>
              </span>

              <input
                data-testid="bookmark-url"
                aria-label="Bookmark URL"
                type="url"
                placeholder="https://example.com"
                value={form.url}
                onChange={(event) => updateForm("url", event.target.value)}
                aria-invalid={Boolean(errors.url)}
              />

              {errors.url && (
                <small className="error" data-testid="url-error">
                  {errors.url}
                </small>
              )}

              {errors.duplicateUrl && (
                <small className="error" data-testid="duplicate-url-error">
                  {errors.duplicateUrl}
                </small>
              )}
            </label>

            <label className="field full-width">
              <span>Description</span>

              <textarea
                data-testid="bookmark-description"
                aria-label="Bookmark description"
                rows="3"
                value={form.description}
                onChange={(event) =>
                  updateForm("description", event.target.value)
                }
              />
            </label>

            <label className="field full-width">
              <span>
                Tags <small>(comma separated)</small>
              </span>

              <input
                data-testid="bookmark-tags"
                aria-label="Bookmark tags"
                placeholder="react, documentation, learning"
                value={form.tags}
                onChange={(event) => updateForm("tags", event.target.value)}
              />
            </label>
          </div>

          {validationMessage && (
            <p
              className="validation-message"
              data-testid="validation-message"
              role="alert"
            >
              {validationMessage}
            </p>
          )}

          <div className="form-actions">
            <button
              className="primary-button"
              type="submit"
              data-testid={editingId ? "update-bookmark" : "save-bookmark"}
            >
              {editingId ? "Update bookmark" : "Save bookmark"}
            </button>

            {editingId && (
              <button
                className="secondary-button"
                type="button"
                data-testid="cancel-edit"
                onClick={resetForm}
              >
                Cancel edit
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Bookmark Collection */}
      <section className="library-panel">
        <div className="section-heading library-heading">
          <div>
            <p className="eyebrow">YOUR COLLECTION</p>
            <h2>
              Bookmarks{" "}
              <span className="result-count">{visibleBookmarks.length}</span>
            </h2>
          </div>

          <label className="sort-field">
            Sort by
            <select
              data-testid="bookmark-sort"
              value={sort}
              onChange={(event) => setSort(event.target.value)}
            >
              <option data-testid="sort-newest" value="newest">
                Newest
              </option>

              <option data-testid="sort-oldest" value="oldest">
                Oldest
              </option>

              <option data-testid="sort-title" value="title">
                Title A-Z
              </option>
            </select>
          </label>
        </div>

        {/* Search */}
        <div className="search-row">
          <label className="search-box">
            <span className="sr-only">Search bookmarks</span>
            <span aria-hidden="true">⌕</span>

            <input
              data-testid="bookmark-search"
              placeholder="Search title, URL, or description..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>

          {search && (
            <button
              className="text-button"
              type="button"
              data-testid="clear-search"
              onClick={() => setSearch("")}
            >
              Clear
            </button>
          )}

          <button
            className={`favorites-toggle ${favoritesOnly ? "active" : ""}`}
            type="button"
            data-testid="favorites-filter"
            aria-pressed={favoritesOnly}
            onClick={() => setFavoritesOnly((value) => !value)}
          >
            ★ Favorites
          </button>

          <span className="sr-only" data-testid="search-results-count">
            {visibleBookmarks.length}
          </span>
        </div>

        {/* Tag Filters */}
        <div
          className="tag-filter"
          data-testid="tag-filter"
          aria-label="Filter by tag"
        >
          <button
            type="button"
            data-testid="filter-tag-all"
            className={activeTag === "all" ? "tag-chip selected" : "tag-chip"}
            onClick={() => setActiveTag("all")}
          >
            All tags
          </button>

          {allTags.map((tag) => (
            <button
              key={tag}
              type="button"
              data-testid={`filter-tag-${normalizeTag(tag)}`}
              className={activeTag === tag ? "tag-chip selected" : "tag-chip"}
              onClick={() => setActiveTag(tag)}
            >
              #{tag}
            </button>
          ))}
        </div>

        {/* Bookmark List */}
        <div className="bookmark-list" data-testid="bookmark-list">
          {visibleBookmarks.length > 0 ? (
            visibleBookmarks.map((bookmark) => (
              <article
                className="bookmark-card"
                key={bookmark.id}
                data-testid={nameTestId(bookmark, "bookmark")}
              >
                <div className="bookmark-main">
                  <div className="bookmark-title-row">
                    <h3 data-testid={nameTestId(bookmark, "bookmark-title")}>
                      {bookmark.title}
                    </h3>

                    <button
                      className={`favorite-button ${
                        bookmark.favorite ? "favorited" : ""
                      }`}
                      type="button"
                      data-testid={nameTestId(bookmark, "favorite-bookmark")}
                      aria-label={`${
                        bookmark.favorite ? "Remove from" : "Add to"
                      } favorites: ${bookmark.title}`}
                      aria-pressed={bookmark.favorite}
                      onClick={() => toggleFavorite(bookmark.id)}
                    >
                      ★
                    </button>

                    <span
                      className="sr-only"
                      data-testid={nameTestId(bookmark, "favorite-status")}
                    >
                      {bookmark.favorite ? "Favorite" : "Not favorite"}
                    </span>
                  </div>

                  <a
                    data-testid={nameTestId(bookmark, "bookmark-url")}
                    href={bookmark.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {bookmark.url}
                  </a>

                  {bookmark.description && (
                    <p
                      data-testid={nameTestId(bookmark, "bookmark-description")}
                    >
                      {bookmark.description}
                    </p>
                  )}

                  <time
                    data-testid={`bookmark-date-${normalizeBookmarkName(
                      bookmark.title,
                    )}`}
                    dateTime={bookmark.createdAt}
                  >
                    {new Date(bookmark.createdAt).toLocaleDateString()}
                  </time>

                  {bookmark.tags.length > 0 && (
                    <div className="bookmark-tags">
                      {bookmark.tags.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          className="tag-chip"
                          data-testid={`bookmark-tag-${normalizeTag(tag)}`}
                          onClick={() => setActiveTag(tag)}
                        >
                          #{tag}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="card-actions">
                  <button
                    type="button"
                    className="secondary-button small"
                    data-testid={nameTestId(bookmark, "edit-bookmark")}
                    onClick={() => startEdit(bookmark)}
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    className="danger-button small"
                    data-testid={nameTestId(bookmark, "delete-bookmark")}
                    onClick={() => setDeleteTarget(bookmark)}
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))
          ) : (
            <div className="empty-state" data-testid="empty-state">
              <span>⌕</span>
              <h3>No bookmarks found</h3>
              <p>Try another search or adjust your filters.</p>
            </div>
          )}
        </div>
      </section>

      {/* Delete Confirmation */}
      {deleteTarget && (
        <div className="dialog-backdrop" role="presentation">
          <section
            className="dialog"
            data-testid="delete-confirmation"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-title"
          >
            <p className="eyebrow">DELETE RESOURCE</p>

            <h2 id="delete-title">Delete "{deleteTarget.title}"?</h2>

            <p>This bookmark will be removed from your collection.</p>

            <div className="form-actions">
              <button
                className="danger-button"
                type="button"
                data-testid="confirm-delete"
                onClick={confirmDelete}
              >
                Delete bookmark
              </button>

              <button
                className="secondary-button"
                type="button"
                data-testid="cancel-delete"
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
