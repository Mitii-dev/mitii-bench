import { useMemo, useState } from "react";

const INITIAL_CHANGES = [
  {
    id: "CH-001",
    section: "Payment Terms",
    oldText: "Payment must be completed within 30 days.",
    newText: "Payment must be completed within 45 days.",
  },
  {
    id: "CH-002",
    section: "Termination Clause",
    oldText: "Either party may terminate with 30 days notice.",
    newText: "Either party may terminate with 60 days written notice.",
  },
  {
    id: "CH-003",
    section: "Confidentiality",
    oldText: "Confidentiality obligations remain valid for 2 years.",
    newText: "Confidentiality obligations remain valid for 5 years.",
  },
  {
    id: "CH-004",
    section: "Liability",
    oldText: "Liability is limited to the total contract value.",
    newText: "Liability is limited to twice the total contract value.",
  },
];

const FILTERS = [
  ["all", "All", "filter-all"],
  ["pending", "Pending", "filter-pending"],
  ["approved", "Approved", "filter-approved"],
  ["changes-requested", "Changes requested", "filter-changes-requested"],
  ["unresolved", "Unresolved", "filter-unresolved"],
];

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f5f6fa",
    color: "#202638",
    padding: "32px 16px",
    fontFamily: "Inter, Arial, sans-serif",
  },
  container: {
    maxWidth: 1050,
    margin: "0 auto",
  },
  card: {
    background: "#fff",
    border: "1px solid #e5e7eb",
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
  },
  muted: { color: "#687386", fontSize: 13 },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: 11,
    border: "1px solid #d5d9e2",
    borderRadius: 7,
    fontSize: 14,
  },
  button: {
    border: "1px solid #d5d9e2",
    borderRadius: 7,
    padding: "9px 13px",
    background: "#fff",
    cursor: "pointer",
    fontWeight: 600,
  },
};

function Status({ status }) {
  const colors = {
    Pending: ["#fff4d6", "#895d00"],
    Approved: ["#dcfce7", "#166534"],
    "Changes requested": ["#fee2e2", "#991b1b"],
  };

  return (
    <span
      data-testid="change-status"
      style={{
        display: "inline-block",
        padding: "5px 9px",
        borderRadius: 20,
        background: colors[status][0],
        color: colors[status][1],
        fontSize: 12,
        fontWeight: 700,
      }}
    >
      {status}
    </span>
  );
}

export function App() {
  const [changes, setChanges] = useState(() =>
    INITIAL_CHANGES.map((change) => ({
      ...change,
      status: "Pending",
      reviewer: "",
      comment: "",
    })),
  );

  const [reviewer, setReviewer] = useState("");
  const [filter, setFilter] = useState("all");
  const [comments, setComments] = useState({});
  const [errors, setErrors] = useState({});

  const approvedCount = changes.filter(
    (change) => change.status === "Approved",
  ).length;

  const unresolvedCount = changes.length - approvedCount;

  const overallStatus =
    unresolvedCount === 0
      ? "Approved"
      : approvedCount > 0
        ? "In review"
        : "Pending review";

  const filteredChanges = useMemo(() => {
    return changes.filter((change) => {
      if (filter === "all") return true;
      if (filter === "unresolved") return change.status !== "Approved";
      if (filter === "pending") return change.status === "Pending";
      if (filter === "approved") return change.status === "Approved";
      return change.status === "Changes requested";
    });
  }, [changes, filter]);

  function makeDecision(id, status) {
    const reviewerName = reviewer.trim();
    const comment = (comments[id] || "").trim();

    if (!reviewerName) {
      setErrors((previous) => ({
        ...previous,
        [id]: "Enter a reviewer name before recording a decision.",
      }));
      return;
    }

    if (status === "Changes requested" && !comment) {
      setErrors((previous) => ({
        ...previous,
        [id]: "Add a comment explaining the requested changes.",
      }));
      return;
    }

    setChanges((previous) =>
      previous.map((change) =>
        change.id === id
          ? {
              ...change,
              status,
              reviewer: reviewerName,
              comment: status === "Changes requested" ? comment : "",
            }
          : change,
      ),
    );

    setErrors((previous) => {
      const next = { ...previous };
      delete next[id];
      return next;
    });
  }

  return (
    <main style={styles.page}>
      <div style={styles.container} data-testid="document-approval-compare">
        <header style={{ marginBottom: 24 }}>
          <p style={styles.muted}>DOCUMENT WORKSPACE / APPROVAL</p>
          <h1 style={{ fontSize: 28, marginBottom: 8 }}>
            Document Approval Comparison
          </h1>
          <p style={styles.muted}>
            Compare revisions, review individual changes, and record decisions.
          </p>
        </header>

        <section style={styles.card}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 16,
              flexWrap: "wrap",
            }}
          >
            <div>
              <p style={styles.muted}>DOCUMENT</p>
              <h2 style={{ fontSize: 20, margin: "5px 0" }}>
                Service Agreement
              </h2>
              <p style={styles.muted}>DOC-2026-001</p>
            </div>
            <div>
              <p style={styles.muted}>OVERALL STATUS</p>
              <strong>{overallStatus}</strong>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              gap: 12,
              flexWrap: "wrap",
              marginTop: 18,
            }}
          >
            <div style={{ flex: 1, minWidth: 140 }}>
              <p style={styles.muted}>Previous revision</p>
              <strong>Version 1.0</strong>
            </div>
            <div style={{ flex: 1, minWidth: 140 }}>
              <p style={styles.muted}>Current revision</p>
              <strong>Version 2.0</strong>
            </div>
          </div>
        </section>

        <section
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
            gap: 12,
            marginBottom: 16,
          }}
        >
          {[
            ["Total changes", changes.length, "total-count"],
            ["Approved", approvedCount, "approved-count"],
            ["Unresolved", unresolvedCount, "unresolved-count"],
          ].map(([label, value, testId]) => (
            <div key={testId} style={styles.card}>
              <p style={styles.muted}>{label}</p>
              <strong data-testid={testId} style={{ fontSize: 27 }}>
                {value}
              </strong>
            </div>
          ))}
        </section>

        <section style={styles.card}>
          <label htmlFor="reviewer-name">
            <strong>Reviewer name</strong>
          </label>
          <input
            id="reviewer-name"
            data-testid="reviewer-name"
            style={{ ...styles.input, marginTop: 9 }}
            placeholder="Enter your name"
            value={reviewer}
            onChange={(event) => setReviewer(event.target.value)}
          />
        </section>

        <section style={styles.card}>
          <h2 style={{ fontSize: 19, marginTop: 0 }}>Revision changes</h2>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 8,
              marginBottom: 20,
            }}
          >
            {FILTERS.map(([value, label, testId]) => (
              <button
                key={value}
                type="button"
                data-testid={testId}
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
                style={{
                  ...styles.button,
                  background: filter === value ? "#202f55" : "#fff",
                  color: filter === value ? "#fff" : "#202638",
                }}
              >
                {label}
              </button>
            ))}
          </div>

          <div style={{ display: "grid", gap: 16 }}>
            {filteredChanges.map((change) => (
              <article
                key={change.id}
                data-testid="change-item"
                style={{
                  border: "1px solid #e3e6ed",
                  borderRadius: 9,
                  padding: 16,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 12,
                    flexWrap: "wrap",
                    marginBottom: 12,
                  }}
                >
                  <div>
                    <p style={styles.muted}>{change.id}</p>
                    <h3 style={{ margin: "4px 0" }}>{change.section}</h3>
                  </div>
                  <Status status={change.status} />
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                    gap: 12,
                  }}
                >
                  <div
                    style={{
                      background: "#fff0f0",
                      borderRadius: 7,
                      padding: 12,
                    }}
                  >
                    <strong style={{ color: "#a33" }}>Previous version</strong>
                    <p style={{ fontSize: 14, lineHeight: 1.6 }}>
                      <del>{change.oldText}</del>
                    </p>
                  </div>

                  <div
                    style={{
                      background: "#eaf8ee",
                      borderRadius: 7,
                      padding: 12,
                    }}
                  >
                    <strong style={{ color: "#16723b" }}>
                      Updated version
                    </strong>
                    <p style={{ fontSize: 14, lineHeight: 1.6 }}>
                      <ins>{change.newText}</ins>
                    </p>
                  </div>
                </div>

                <div style={{ marginTop: 14 }}>
                  <label htmlFor={`comment-${change.id}`}>
                    <strong style={{ fontSize: 13 }}>Reviewer comment</strong>
                  </label>
                  <textarea
                    id={`comment-${change.id}`}
                    data-testid="change-comment"
                    value={comments[change.id] || ""}
                    onChange={(event) =>
                      setComments((previous) => ({
                        ...previous,
                        [change.id]: event.target.value,
                      }))
                    }
                    placeholder="Required when requesting changes"
                    rows={2}
                    style={{
                      ...styles.input,
                      marginTop: 7,
                      resize: "vertical",
                    }}
                  />
                </div>

                {change.reviewer && (
                  <p style={styles.muted}>
                    Last reviewed by {change.reviewer}
                    {change.comment ? ` — ${change.comment}` : ""}
                  </p>
                )}

                {errors[change.id] && (
                  <p
                    role="alert"
                    data-testid="review-error"
                    style={{ color: "#b42318", fontSize: 13 }}
                  >
                    {errors[change.id]}
                  </p>
                )}

                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 9,
                    marginTop: 12,
                  }}
                >
                  <button
                    type="button"
                    data-testid="approve-change"
                    onClick={() => makeDecision(change.id, "Approved")}
                    style={{
                      ...styles.button,
                      background: "#166534",
                      color: "#fff",
                    }}
                  >
                    Approve
                  </button>

                  <button
                    type="button"
                    data-testid="request-changes"
                    onClick={() => makeDecision(change.id, "Changes requested")}
                    style={{
                      ...styles.button,
                      color: "#991b1b",
                    }}
                  >
                    Request changes
                  </button>
                </div>
              </article>
            ))}

            {filteredChanges.length === 0 && (
              <p role="status" style={styles.muted}>
                No changes match this filter.
              </p>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
