import { useEffect, useState } from "react";
import { errorMessage } from "../api/client.js";
import { addComment } from "../api/comments.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { readComments, writeComments } from "../comments/storage.js";

export function Comments({ product }) {
  const { status, user } = useAuth();
  const [added, setAdded] = useState(() => readComments(product.id));
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    setAdded(readComments(product.id));
    setDraft("");
    setError(null);
  }, [product.id]);

  async function onSubmit(event) {
    event.preventDefault();
    const body = draft.trim();
    if (!body) {
      setError("Write a comment first.");
      return;
    }
    setPending(true);
    setError(null);
    try {
      const comment = await addComment({ body, productId: product.id, userId: user.id });
      const next = [...readComments(product.id), comment];
      writeComments(product.id, next);
      setAdded(next);
      setDraft("");
    } catch (err) {
      setError(errorMessage(err, "Could not post your comment"));
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="comments" data-testid="comments">
      <h2>Comments</h2>
      <ul>
        {(product.reviews ?? []).map((review, i) => (
          <li key={`review-${i}`} data-testid="comment">
            <strong data-testid="comment-author">{review.reviewerName}</strong>{" "}
            <span data-testid="comment-rating">{review.rating}/5</span>
            <p data-testid="comment-body">{review.comment}</p>
          </li>
        ))}
        {added.map((comment) => (
          <li key={`comment-${comment.id}`} data-testid="comment">
            <strong data-testid="comment-author">{comment.user?.fullName ?? comment.user?.username}</strong>
            <p data-testid="comment-body">{comment.body}</p>
          </li>
        ))}
      </ul>

      {status === "authenticated" ? (
        <form onSubmit={onSubmit} className="comment-form">
          <textarea
            data-testid="comment-input"
            placeholder="Share your thoughts"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          {error && (
            <p className="error" data-testid="comment-error" role="alert">
              {error}
            </p>
          )}
          <button type="submit" data-testid="comment-submit" disabled={pending}>
            {pending ? "Posting…" : "Post comment"}
          </button>
        </form>
      ) : (
        <p>
          <a data-testid="comment-login" href="#/login">
            Log in to comment
          </a>
        </p>
      )}
    </section>
  );
}
