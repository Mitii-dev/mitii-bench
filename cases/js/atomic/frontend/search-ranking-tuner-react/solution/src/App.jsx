import { useMemo, useState } from "react";

const BASELINE_WEIGHTS = {
  text: 60,
  freshness: 25,
  popularity: 15,
};

const QUERIES = [
  {
    id: "wireless-headphones",
    label: "wireless headphones",
    documents: [
      {
        id: "doc-101",
        title: "Wireless Noise-Cancelling Headphones",
        text: 0.96,
        freshness: 0.58,
        popularity: 0.84,
        relevance: 3,
      },
      {
        id: "doc-102",
        title: "Affordable Bluetooth Earbuds",
        text: 0.72,
        freshness: 0.94,
        popularity: 0.91,
        relevance: 2,
      },
      {
        id: "doc-103",
        title: "Portable Bluetooth Speakers",
        text: 0.38,
        freshness: 0.82,
        popularity: 0.76,
        relevance: 0,
      },
      {
        id: "doc-104",
        title: "Professional Studio Headphones",
        text: 0.81,
        freshness: 0.43,
        popularity: 0.57,
        relevance: 2,
      },
      {
        id: "doc-105",
        title: "Wired Gaming Headset",
        text: 0.56,
        freshness: 0.71,
        popularity: 0.62,
        relevance: 1,
      },
    ],
  },
  {
    id: "running-shoes",
    label: "running shoes",
    documents: [
      {
        id: "doc-201",
        title: "Lightweight Road Running Shoes",
        text: 0.95,
        freshness: 0.66,
        popularity: 0.79,
        relevance: 3,
      },
      {
        id: "doc-202",
        title: "Trail Running Shoes for Beginners",
        text: 0.82,
        freshness: 0.91,
        popularity: 0.68,
        relevance: 3,
      },
      {
        id: "doc-203",
        title: "Casual Everyday Sneakers",
        text: 0.54,
        freshness: 0.95,
        popularity: 0.93,
        relevance: 1,
      },
      {
        id: "doc-204",
        title: "Running Shoe Cushioning Guide",
        text: 0.68,
        freshness: 0.48,
        popularity: 0.55,
        relevance: 2,
      },
      {
        id: "doc-205",
        title: "Leather Formal Shoes",
        text: 0.22,
        freshness: 0.72,
        popularity: 0.81,
        relevance: 0,
      },
    ],
  },
];

const SIGNALS = [
  { key: "text", label: "Text relevance", testId: "text-weight" },
  { key: "freshness", label: "Freshness", testId: "freshness-weight" },
  { key: "popularity", label: "Popularity", testId: "popularity-weight" },
];

export function rankDocuments(documents, weights) {
  const totalWeight = weights.text + weights.freshness + weights.popularity;

  return documents
    .map((document) => {
      const score =
        totalWeight === 0
          ? 0
          : (document.text * weights.text +
              document.freshness * weights.freshness +
              document.popularity * weights.popularity) /
            totalWeight;

      return {
        ...document,
        score,
      };
    })
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.text !== a.text) return b.text - a.text;
      return a.id.localeCompare(b.id);
    });
}

export function calculateNdcg(rankedDocuments, limit = 5) {
  const gain = (relevance) => 2 ** relevance - 1;
  const discount = (position) => Math.log2(position + 1);

  const dcg = rankedDocuments
    .slice(0, limit)
    .reduce(
      (sum, document, index) =>
        sum + gain(document.relevance) / discount(index + 1),
      0,
    );

  const idealDcg = [...rankedDocuments]
    .sort((a, b) => b.relevance - a.relevance)
    .slice(0, limit)
    .reduce(
      (sum, document, index) =>
        sum + gain(document.relevance) / discount(index + 1),
      0,
    );

  return idealDcg === 0 ? 0 : dcg / idealDcg;
}

export function evaluateRanking(documents, weights) {
  const ranked = rankDocuments(documents, weights);

  return {
    results: ranked,
    ndcg: calculateNdcg(ranked),
  };
}

function averageNdcg(weights) {
  const values = QUERIES.map(
    (query) => evaluateRanking(query.documents, weights).ndcg,
  );

  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function formatMetric(value) {
  return `${(value * 100).toFixed(1)}%`;
}

const styles = {
  page: {
    minHeight: "100vh",
    padding: "32px 20px",
    background: "#f4f6fa",
    color: "#182230",
    fontFamily: "Inter, system-ui, sans-serif",
  },
  shell: {
    maxWidth: 1120,
    margin: "0 auto",
  },
  heading: {
    margin: "0 0 8px",
    fontSize: 28,
    fontWeight: 750,
  },
  muted: {
    color: "#667085",
    fontSize: 14,
  },
  panel: {
    background: "#ffffff",
    border: "1px solid #e4e7ec",
    borderRadius: 12,
    padding: 20,
    marginTop: 20,
  },
  sectionTitle: {
    margin: "0 0 16px",
    fontSize: 17,
    fontWeight: 700,
  },
  queryLabel: {
    display: "block",
    fontSize: 13,
    fontWeight: 650,
    marginBottom: 8,
  },
  select: {
    width: "100%",
    maxWidth: 420,
    padding: "10px 12px",
    border: "1px solid #d0d5dd",
    borderRadius: 8,
    background: "#fff",
    fontSize: 14,
  },
  weightGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
    gap: 16,
  },
  weightLabel: {
    display: "block",
    fontSize: 13,
    fontWeight: 650,
    marginBottom: 7,
  },
  numberInput: {
    width: "100%",
    boxSizing: "border-box",
    padding: "9px 10px",
    border: "1px solid #d0d5dd",
    borderRadius: 8,
    fontSize: 14,
  },
  metrics: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
    gap: 12,
    marginTop: 20,
  },
  metric: {
    background: "#f8fafc",
    border: "1px solid #e4e7ec",
    borderRadius: 10,
    padding: 16,
  },
  metricLabel: {
    color: "#667085",
    fontSize: 12,
    fontWeight: 650,
  },
  metricValue: {
    display: "block",
    marginTop: 6,
    fontSize: 25,
    fontWeight: 750,
    fontVariantNumeric: "tabular-nums",
  },
  comparison: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
    gap: 16,
    alignItems: "start",
  },
  resultCard: {
    minWidth: 0,
    background: "#fff",
    border: "1px solid #e4e7ec",
    borderRadius: 12,
    padding: 16,
  },
  resultHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  resultTitle: {
    margin: 0,
    fontSize: 16,
    fontWeight: 700,
  },
  resultList: {
    listStyle: "none",
    padding: 0,
    margin: 0,
  },
  resultItem: {
    display: "grid",
    gridTemplateColumns: "28px minmax(0, 1fr) auto",
    gap: 10,
    alignItems: "center",
    padding: "12px 0",
    borderTop: "1px solid #eef0f3",
  },
  rank: {
    color: "#667085",
    fontSize: 13,
    fontWeight: 700,
  },
  documentTitle: {
    fontSize: 13,
    fontWeight: 650,
    lineHeight: 1.4,
  },
  documentMeta: {
    marginTop: 4,
    color: "#667085",
    fontSize: 11,
  },
  score: {
    textAlign: "right",
    fontSize: 13,
    fontWeight: 700,
    fontVariantNumeric: "tabular-nums",
  },
  badge: {
    display: "inline-block",
    marginTop: 4,
    padding: "2px 6px",
    borderRadius: 5,
    background: "#eef2ff",
    color: "#4338ca",
    fontSize: 10,
    fontWeight: 700,
  },
};

function Metric({ label, value, testId }) {
  return (
    <div style={styles.metric}>
      <span style={styles.metricLabel}>{label}</span>
      <strong style={styles.metricValue} data-testid={testId}>
        {formatMetric(value)}
      </strong>
    </div>
  );
}

function ResultList({ title, results, testId }) {
  return (
    <section style={styles.resultCard}>
      <div style={styles.resultHeader}>
        <h3 style={styles.resultTitle}>{title}</h3>
        <span style={styles.muted}>{results.length} results</span>
      </div>

      <ol
        aria-label={`${title} ranking`}
        data-testid={testId}
        style={styles.resultList}
      >
        {results.map((document, index) => (
          <li key={document.id} style={styles.resultItem}>
            <span style={styles.rank}>#{index + 1}</span>

            <div>
              <div style={styles.documentTitle}>{document.title}</div>
              <div style={styles.documentMeta}>
                Relevance judgment: {document.relevance}/3
              </div>
              <span style={styles.badge}>{document.id}</span>
            </div>

            <span style={styles.score}>{document.score.toFixed(3)}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function App() {
  const [selectedQueryId, setSelectedQueryId] = useState(QUERIES[0].id);
  const [weights, setWeights] = useState({
    text: 40,
    freshness: 40,
    popularity: 20,
  });

  const selectedQuery = QUERIES.find((query) => query.id === selectedQueryId);

  const baseline = useMemo(
    () => evaluateRanking(selectedQuery.documents, BASELINE_WEIGHTS),
    [selectedQuery],
  );

  const tuned = useMemo(
    () => evaluateRanking(selectedQuery.documents, weights),
    [selectedQuery, weights],
  );

  const baselineAverage = useMemo(() => averageNdcg(BASELINE_WEIGHTS), []);

  const tunedAverage = useMemo(() => averageNdcg(weights), [weights]);

  function updateWeight(key, rawValue) {
    const parsed = Number(rawValue);
    const value = Number.isFinite(parsed)
      ? Math.max(0, Math.min(100, parsed))
      : 0;

    setWeights((current) => ({
      ...current,
      [key]: value,
    }));
  }

  return (
    <main style={styles.page}>
      <div style={styles.shell} data-testid="ranking-console">
        <header>
          <h1 style={styles.heading}>Search Ranking Tuning Console</h1>
          <p style={styles.muted}>
            Adjust ranking signals and evaluate result quality against labeled
            search queries.
          </p>
        </header>

        <section style={styles.panel}>
          <h2 style={styles.sectionTitle}>Evaluation query</h2>
          <label htmlFor="query-selector" style={styles.queryLabel}>
            Labeled query
          </label>
          <select
            id="query-selector"
            data-testid="query-selector"
            value={selectedQueryId}
            onChange={(event) => setSelectedQueryId(event.target.value)}
            style={styles.select}
          >
            {QUERIES.map((query) => (
              <option key={query.id} value={query.id}>
                {query.label}
              </option>
            ))}
          </select>
        </section>

        <section style={styles.panel}>
          <h2 style={styles.sectionTitle}>Ranking weights</h2>
          <div style={styles.weightGrid}>
            {SIGNALS.map((signal) => (
              <div key={signal.key}>
                <label htmlFor={signal.testId} style={styles.weightLabel}>
                  {signal.label} (0–100)
                </label>
                <input
                  id={signal.testId}
                  data-testid={signal.testId}
                  type="number"
                  min="0"
                  max="100"
                  step="1"
                  value={weights[signal.key]}
                  onChange={(event) =>
                    updateWeight(signal.key, event.target.value)
                  }
                  style={styles.numberInput}
                />
              </div>
            ))}
          </div>
          <p style={styles.muted}>
            Weights are normalized during scoring. Set all weights to zero to
            produce a deterministic tie-break-only ranking.
          </p>
        </section>

        <section style={styles.metrics} aria-label="Ranking quality metrics">
          <Metric
            label="Baseline NDCG@5"
            value={baseline.ndcg}
            testId="baseline-ndcg"
          />
          <Metric label="Tuned NDCG@5" value={tuned.ndcg} testId="tuned-ndcg" />
          <Metric
            label="Baseline average NDCG@5"
            value={baselineAverage}
            testId="baseline-average-ndcg"
          />
          <Metric
            label="Tuned average NDCG@5"
            value={tunedAverage}
            testId="tuned-average-ndcg"
          />
        </section>

        <section style={styles.panel}>
          <h2 style={styles.sectionTitle}>
            Result ordering: “{selectedQuery.label}”
          </h2>
          <div style={styles.comparison}>
            <ResultList
              title="Baseline ranking"
              results={baseline.results}
              testId="baseline-results"
            />
            <ResultList
              title="Tuned ranking"
              results={tuned.results}
              testId="tuned-results"
            />
          </div>
        </section>
      </div>
    </main>
  );
}
