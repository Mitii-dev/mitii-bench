import { useState } from "react";

export function CouponForm({ code, error, onApply, onRemove }) {
  const [draft, setDraft] = useState("");

  function submit(event) {
    event.preventDefault();
    if (onApply(draft)) setDraft("");
  }

  return (
    <div className="coupon">
      {code ? (
        <p>
          Coupon <strong data-testid="coupon-applied">{code}</strong>{" "}
          <button type="button" data-testid="coupon-remove" onClick={onRemove}>
            Remove
          </button>
        </p>
      ) : (
        <form onSubmit={submit}>
          <input
            data-testid="coupon-input"
            aria-label="Coupon code"
            placeholder="Coupon code"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <button type="submit" data-testid="coupon-apply">
            Apply
          </button>
        </form>
      )}
      {error && (
        <p className="error" data-testid="coupon-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
