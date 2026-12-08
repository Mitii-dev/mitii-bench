import { useMemo, useState } from "react";

export const SEARCH_QUERIES = [
  {
    id: "q1",
    text: "how to improve battery life on a laptop",
    judgments: [
      { id: "d1", title: "Laptop battery optimization guide", grade: 3 },
      { id: "d2", title: "Power management settings for laptops", grade: 3 },
      { id: "d3", title: "Understanding lithium-ion battery health", grade: 2 },
      { id: "d4", title: "Laptop charging habits explained", grade: 2 },
      { id: "d5", title: "Best laptops for students", grade: 1 },
      { id: "d6", title: "Laptop display troubleshooting", grade: 0 },
      { id: "d7", title: "External battery pack buying guide", grade: 1 },
      { id: "d8", title: "Desktop computer power supplies", grade: 0 },
    ],
    systems: {
      systemA: ["d1", "d5", "d2", "d6", "d3", "d4"],
      systemB: ["d3", "d4", "d1", "d2", "d7", "d5"],
    },
  },
  {
    id: "q2",
    text: "best practices for securing a REST API",
    judgments: [
      { id: "d11", title: "REST API security best practices", grade: 3 },
      { id: "d12", title: "OAuth 2.0 and API authorization", grade: 3 },
      { id: "d13", title: "Rate limiting and abuse prevention", grade: 2 },
      { id: "d14", title: "Secure API input validation", grade: 2 },
      { id: "d15", title: "REST API versioning strategies", grade: 1 },
      { id: "d16", title: "Introduction to frontend routing", grade: 0 },
      { id: "d17", title: "Database indexing fundamentals", grade: 0 },
      { id: "d18", title: "Web application security checklist", grade: 2 },
    ],
    systems: {
      systemA: ["d15", "d11", "d16", "d12", "d17", "d13"],
      systemB: ["d11", "d12", "d18", "d14", "d13", "d15"],
    },
  },
  {
    id: "q3",
    text: "explain vector databases and semantic search",
    judgments: [
      { id: "d21", title: "Vector databases explained", grade: 3 },
      { id: "d22", title: "Semantic search with vector embeddings", grade: 3 },
      { id: "d23", title: "Approximate nearest neighbor search", grade: 2 },
      { id: "d24", title: "Embedding models and similarity metrics", grade: 2 },
      { id: "d25", title: "Relational database normalization", grade: 0 },
      { id: "d26", title: "Search engine crawling basics", grade: 1 },
      { id: "d27", title: "Building a recommendation engine", grade: 1 },
      { id: "d28", title: "SQL query optimization", grade: 0 },
    ],
    systems: {
      systemA: ["d21", "d22", "d23", "d25", "d26", "d24"],
      systemB: ["d26", "d27", "d21", "d25", "d22", "d28"],
    },
  },
];

export const METRIC_KEYS = ["precision", "recall", "f1", "mrr", "map", "ndcg"];

export function uniqueRankedIds(rankedIds) {
  const seen = new Set();

  return rankedIds.filter((id) => {
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

export function calculateDcg(grades) {
  return grades.reduce(
    (sum, grade, index) => sum + (2 ** grade - 1) / Math.log2(index + 2),
    0,
  );
}

export function evaluateRetrieval(judgments, rankedIds, cutoff = 5) {
  const k = Math.max(1, Math.min(10, Math.floor(Number(cutoff) || 1)));
  const judgmentById = new Map(
    judgments.map((judgment) => [judgment.id, judgment]),
  );

  const uniqueIds = uniqueRankedIds(rankedIds);
  const topIds = uniqueIds.slice(0, k);

  const grades = topIds.map((id) => judgmentById.get(id)?.grade ?? 0);

  const relevantTotal = judgments.filter(
    (judgment) => judgment.grade >= 2,
  ).length;

  const relevantRetrieved = grades.filter((grade) => grade >= 2).length;

  const precision = relevantRetrieved / k;
  const recall = relevantTotal === 0 ? 0 : relevantRetrieved / relevantTotal;

  const f1 =
    precision + recall === 0
      ? 0
      : (2 * precision * recall) / (precision + recall);

  const firstRelevantIndex = grades.findIndex((grade) => grade >= 2);
  const mrr = firstRelevantIndex === -1 ? 0 : 1 / (firstRelevantIndex + 1);

  let precisionSum = 0;
  let relevantSeen = 0;

  grades.forEach((grade, index) => {
    if (grade >= 2) {
      relevantSeen += 1;
      precisionSum += relevantSeen / (index + 1);
    }
  });

  const map = relevantTotal === 0 ? 0 : precisionSum / relevantTotal;

  const idealGrades = judgments
    .map((judgment) => judgment.grade)
    .sort((a, b) => b - a)
    .slice(0, k);

  const dcg = calculateDcg(grades);
  const idealDcg = calculateDcg(idealGrades);

  const ndcg = relevantTotal === 0 || idealDcg === 0 ? 0 : dcg / idealDcg;

  return {
    precision,
    recall,
    f1,
    mrr,
    map,
    ndcg,
    relevantTotal,
    relevantRetrieved,
    cutoff: k,
    results: topIds.map((id, index) => {
      const judgment = judgmentById.get(id);

      return {
        id,
        title: judgment?.title ?? `Unjudged document (${id})`,
        grade: judgment?.grade ?? 0,
        rank: index + 1,
        judged: Boolean(judgment),
      };
    }),
  };
}

export function aggregateMetrics(queries, systemKey, cutoff = 5) {
  const evaluations = queries.map((query) =>
    evaluateRetrieval(query.judgments, query.systems[systemKey] ?? [], cutoff),
  );

  const averages = Object.fromEntries(
    METRIC_KEYS.map((key) => [
      key,
      evaluations.length === 0
        ? 0
        : evaluations.reduce((sum, item) => sum + item[key], 0) /
          evaluations.length,
    ]),
  );

  return {
    ...averages,
    queryCount: evaluations.length,
    evaluations,
  };
}

const METRIC_LABELS = {
  precision: "Precision@k",
  recall: "Recall@k",
  f1: "F1@k",
  mrr: "MRR@k",
  map: "MAP@k",
  ndcg: "NDCG@k",
};

const styles = {
  page: {
    minHeight: "100vh",
    padding: "32px 20px",
    background: "#f4f6fa",
    color: "#182230",
    fontFamily: "Inter, system-ui, sans-serif",
  },
  shell: {
    maxWidth: 1180,
    margin: "0 auto",
  },
  title: {
    margin: "0 0 8px",
    fontSize: 28,
    fontWeight: 750,
  },
  muted: {
    color: "#667085",
    fontSize: 13,
    lineHeight: 1.5,
  },
  panel: {
    background: "#fff",
    border: "1px solid #e4e7ec",
    borderRadius: 12,
    padding: 20,
    marginTop: 18,
  },
  panelTitle: {
    margin: "0 0 14px",
    fontSize: 16,
    fontWeight: 700,
  },
  controls: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: 16,
  },
  label: {
    display: "block",
    marginBottom: 7,
    fontSize: 13,
    fontWeight: 650,
  },
  select: {
    width: "100%",
    boxSizing: "border-box",
    padding: "10px 12px",
    border: "1px solid #d0d5dd",
    borderRadius: 8,
    background: "#fff",
    fontSize: 14,
  },
  metricGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))",
    gap: 10,
  },
  metric: {
    padding: 13,
    border: "1px solid #e4e7ec",
    borderRadius: 9,
    background: "#f8fafc",
  },
  metricLabel: {
    display: "block",
    color: "#667085",
    fontSize: 11,
    fontWeight: 650,
  },
  metricValue: {
    display: "block",
    marginTop: 5,
    fontSize: 21,
    fontWeight: 750,
    fontVariantNumeric: "tabular-nums",
  },
  systems: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
    gap: 14,
    alignItems: "start",
  },
  system: {
    minWidth: 0,
    padding: 16,
    border: "1px solid #e4e7ec",
    borderRadius: 10,
  },
  systemTitle: {
    margin: "0 0 12px",
    fontSize: 15,
    fontWeight: 700,
  },
  resultList: {
    listStyle: "none",
    padding: 0,
    margin: "14px 0 0",
  },
  result: {
    display: "grid",
    gridTemplateColumns: "26px minmax(0, 1fr) auto",
    alignItems: "center",
    gap: 9,
    padding: "11px 0",
    borderTop: "1px solid #eef0f3",
  },
  rank: {
    color: "#667085",
    fontSize: 12,
    fontWeight: 700,
  },
  resultTitle: {
    fontSize: 12,
    fontWeight: 650,
    lineHeight: 1.4,
  },
  resultMeta: {
    marginTop: 3,
    color: "#667085",
    fontSize: 11,
  },
  grade: {
    padding: "4px 7px",
    borderRadius: 6,
    background: "#eef2ff",
    color: "#4338ca",
    fontSize: 11,
    fontWeight: 700,
  },
  tableWrap: {
    overflowX: "auto",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    fontSize: 12,
    textAlign: "right",
  },
  th: {
    padding: "10px 8px",
    color: "#667085",
    background: "#f8fafc",
    fontWeight: 700,
    whiteSpace: "nowrap",
  },
  td: {
    padding: "10px 8px",
    borderTop: "1px solid #eef0f3",
    fontVariantNumeric: "tabular-nums",
  },
  left: {
    textAlign: "left",
  },
};

function formatMetric(value) {
  return `${(value * 100).toFixed(1)}%`;
}

function MetricCards({ metrics, prefix }) {
  return (
    <div style={styles.metricGrid}>
      {METRIC_KEYS.map((key) => (
        <div key={key} style={styles.metric}>
          <span style={styles.metricLabel}>{METRIC_LABELS[key]}</span>
          <strong style={styles.metricValue} data-testid={`${prefix}-${key}`}>
            {formatMetric(metrics[key])}
          </strong>
        </div>
      ))}
    </div>
  );
}

function SystemPanel({ title, evaluation, prefix }) {
  return (
    <section style={styles.system}>
      <h3 style={styles.systemTitle}>{title}</h3>

      <MetricCards metrics={evaluation} prefix={prefix} />

      <ol
        aria-label={`${title} retrieved documents`}
        data-testid={`${prefix}-results`}
        style={styles.resultList}
      >
        {evaluation.results.map((result) => (
          <li key={result.id} style={styles.result}>
            <span style={styles.rank}>#{result.rank}</span>
            <div>
              <div style={styles.resultTitle}>{result.title}</div>
              <div style={styles.resultMeta}>
                {result.id} · {result.judged ? "Judged" : "Unjudged"}
              </div>
            </div>
            <span style={styles.grade}>Grade {result.grade}/3</span>
          </li>
        ))}
      </ol>

      {evaluation.results.length === 0 && (
        <p style={styles.muted}>No retrieved documents for this query.</p>
      )}
    </section>
  );
}

export function App() {
  const [selectedQueryId, setSelectedQueryId] = useState(SEARCH_QUERIES[0].id);
  const [cutoff, setCutoff] = useState(5);

  const selectedQuery = SEARCH_QUERIES.find(
    (query) => query.id === selectedQueryId,
  );

  const systemA = useMemo(
    () =>
      evaluateRetrieval(
        selectedQuery.judgments,
        selectedQuery.systems.systemA,
        cutoff,
      ),
    [selectedQuery, cutoff],
  );

  const systemB = useMemo(
    () =>
      evaluateRetrieval(
        selectedQuery.judgments,
        selectedQuery.systems.systemB,
        cutoff,
      ),
    [selectedQuery, cutoff],
  );

  const aggregateA = useMemo(
    () => aggregateMetrics(SEARCH_QUERIES, "systemA", cutoff),
    [cutoff],
  );

  const aggregateB = useMemo(
    () => aggregateMetrics(SEARCH_QUERIES, "systemB", cutoff),
    [cutoff],
  );

  return (
    <main style={styles.page}>
      <div style={styles.shell} data-testid="semantic-search-workbench">
        <header>
          <h1 style={styles.title}>Semantic Search Evaluation</h1>
          <p style={styles.muted}>
            Compare retrieval quality against graded relevance judgments using
            standard information-retrieval metrics.
          </p>
        </header>

        <section style={styles.panel}>
          <h2 style={styles.panelTitle}>Evaluation configuration</h2>
          <div style={styles.controls}>
            <div>
              <label htmlFor="query-selector" style={styles.label}>
                Search query
              </label>
              <select
                id="query-selector"
                data-testid="query-selector"
                value={selectedQueryId}
                onChange={(event) => setSelectedQueryId(event.target.value)}
                style={styles.select}
              >
                {SEARCH_QUERIES.map((query) => (
                  <option key={query.id} value={query.id}>
                    {query.text}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cutoff-selector" style={styles.label}>
                Ranking cutoff (k)
              </label>
              <select
                id="cutoff-selector"
                data-testid="cutoff-selector"
                value={cutoff}
                onChange={(event) =>
                  setCutoff(
                    Math.max(1, Math.min(10, Number(event.target.value) || 1)),
                  )
                }
                style={styles.select}
              >
                {Array.from({ length: 10 }, (_, index) => index + 1).map(
                  (value) => (
                    <option key={value} value={value}>
                      Top {value}
                    </option>
                  ),
                )}
              </select>
            </div>
          </div>
          <p style={styles.muted}>
            Binary relevance threshold: grade 2 or higher. Unjudged documents
            count as non-relevant.
          </p>
        </section>

        <section style={styles.panel}>
          <h2 style={styles.panelTitle}>
            Per-query evaluation: {selectedQuery.text}
          </h2>
          <div style={styles.systems}>
            <SystemPanel
              title="Retrieval System A"
              evaluation={systemA}
              prefix="system-a"
            />
            <SystemPanel
              title="Retrieval System B"
              evaluation={systemB}
              prefix="system-b"
            />
          </div>
        </section>

        <section style={styles.panel}>
          <h2 style={styles.panelTitle}>Per-query metric comparison</h2>
          <div style={styles.tableWrap}>
            <table data-testid="per-query-comparison" style={styles.table}>
              <thead>
                <tr>
                  <th style={{ ...styles.th, ...styles.left }}>Metric</th>
                  <th style={styles.th}>System A</th>
                  <th style={styles.th}>System B</th>
                  <th style={styles.th}>Difference (B − A)</th>
                </tr>
              </thead>
              <tbody>
                {METRIC_KEYS.map((key) => (
                  <tr key={key}>
                    <th scope="row" style={{ ...styles.td, ...styles.left }}>
                      {METRIC_LABELS[key]}
                    </th>
                    <td style={styles.td}>{formatMetric(systemA[key])}</td>
                    <td style={styles.td}>{formatMetric(systemB[key])}</td>
                    <td style={styles.td}>
                      {`${systemB[key] - systemA[key] >= 0 ? "+" : ""}${(
                        (systemB[key] - systemA[key]) *
                        100
                      ).toFixed(1)} pp`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section style={styles.panel}>
          <h2 style={styles.panelTitle}>
            Aggregate macro averages across {SEARCH_QUERIES.length} queries
          </h2>
          <div style={styles.systems}>
            <section>
              <h3 style={styles.systemTitle}>System A</h3>
              <div data-testid="aggregate-metrics">
                <MetricCards metrics={aggregateA} prefix="aggregate-a" />
              </div>
            </section>
            <section>
              <h3 style={styles.systemTitle}>System B</h3>
              <MetricCards metrics={aggregateB} prefix="aggregate-b" />
            </section>
          </div>
          <p style={styles.muted}>
            Each query contributes equally to the macro average, including
            queries with no relevant judged documents.
          </p>
        </section>
      </div>
    </main>
  );
}
