import { useEffect, useState } from "react";
import { useAuth } from "../auth/AuthContext.jsx";
import { hasDeliveredPurchase, readReviews, validateReview, writeReviews } from "../reviews/storage.js";

const EMPTY_DRAFT = { rating: "", body: "" };

export function Reviews({ product }) {
  const { status, user } = useAuth();
  const [reviews, setReviews] = useState(() => readReviews(product.id));
  const [filter, setFilter] = useState("all");
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [error, setError] = useState(null);

  useEffect(() => {
    setReviews(readReviews(product.id));
    setEditingId(null);
    setDraft(EMPTY_DRAFT);
    setError(null);
  }, [product.id]);

  const apiRatings = (product.reviews ?? []).map((r) => r.rating);
  const allRatings = [...apiRatings, ...reviews.map((r) => r.rating)];
  const average = allRatings.length ? allRatings.reduce((a, b) => a + b, 0) / allRatings.length : 0;
  const visible = filter === "all" ? reviews : reviews.filter((r) => r.rating === Number(filter));
  const mine = status === "authenticated" ? reviews.find((r) => r.userId === user.id) : null;
  const showForm = status === "authenticated" && (!mine || editingId === mine.id);

  function save(next) {
    writeReviews(product.id, next);
    setReviews(next);
  }

  function onSubmit(event) {
    event.preventDefault();
    const values = { rating: Number(draft.rating), body: draft.body.trim() };
    const problem = validateReview(values);
    if (problem) {
      setError(problem);
      return;
    }
    const now = new Date().toISOString();
    if (editingId) {
      save(reviews.map((r) => (r.id === editingId ? { ...r, ...values, updatedAt: now } : r)));
    } else {
      save([
        ...reviews,
        {
          id: Date.now(),
          productId: product.id,
          userId: user.id,
          author: `${user.firstName} ${user.lastName}`.trim(),
          ...values,
          verified: hasDeliveredPurchase(user.id, product.id),
          createdAt: now,
        },
      ]);
    }
    setEditingId(null);
    setDraft(EMPTY_DRAFT);
    setError(null);
  }

  function startEdit(review) {
    setEditingId(review.id);
    setDraft({ rating: String(review.rating), body: review.body });
    setError(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setDraft(EMPTY_DRAFT);
    setError(null);
  }

  return (
    <section className="reviews" data-testid="reviews">
      <h2>Reviews</h2>
      <p>
        <strong data-testid="review-average">{average.toFixed(1)}</strong> out of 5 ·{" "}
        <span data-testid="review-count">{allRatings.length}</span> ratings
      </p>

      <label>
        Show{" "}
        <select data-testid="review-filter" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="all">All ratings</option>
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={String(n)}>
              {n} stars
            </option>
          ))}
        </select>
      </label>

      <ul>
        {visible.map((review) => (
          <li key={review.id} data-testid="local-review">
            <strong data-testid="local-review-author">{review.author}</strong>{" "}
            <span data-testid="local-review-rating">{review.rating}/5</span>{" "}
            {review.verified && (
              <span className="badge" data-testid="local-review-verified">
                Verified purchase
              </span>
            )}
            <p data-testid="local-review-body">{review.body}</p>
            {status === "authenticated" && review.userId === user.id && editingId !== review.id && (
              <>
                <button type="button" data-testid="review-edit" onClick={() => startEdit(review)}>
                  Edit
                </button>
                <button type="button" data-testid="review-delete" onClick={() => save(reviews.filter((r) => r.id !== review.id))}>
                  Delete
                </button>
              </>
            )}
          </li>
        ))}
      </ul>
      {reviews.length > 0 && visible.length === 0 && (
        <p className="muted" data-testid="review-filter-empty">
          No reviews with that rating.
        </p>
      )}

      {status !== "authenticated" && (
        <p>
          <a data-testid="review-login" href="#/login">
            Log in to write a review
          </a>
        </p>
      )}
      {showForm && (
        <form className="review-form" data-testid="review-form" onSubmit={onSubmit}>
          <select
            data-testid="review-rating"
            aria-label="Rating"
            value={draft.rating}
            onChange={(e) => setDraft((d) => ({ ...d, rating: e.target.value }))}
          >
            <option value="">Rating…</option>
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={String(n)}>
                {n} stars
              </option>
            ))}
          </select>
          <textarea
            data-testid="review-body"
            placeholder="What did you think?"
            value={draft.body}
            onChange={(e) => setDraft((d) => ({ ...d, body: e.target.value }))}
          />
          {error && (
            <p className="error" data-testid="review-error" role="alert">
              {error}
            </p>
          )}
          <button type="submit" data-testid="review-submit">
            {editingId ? "Save review" : "Post review"}
          </button>
          {editingId && (
            <button type="button" data-testid="review-cancel" onClick={cancelEdit}>
              Cancel
            </button>
          )}
        </form>
      )}
    </section>
  );
}
