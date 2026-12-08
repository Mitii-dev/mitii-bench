import { useMemo, useState } from "react";

const PRODUCTS = [
  {
    id: "p1",
    name: "Wireless Headphones",
    category: "Audio",
    price: 120,
    rating: 4.6,
  },
  {
    id: "p2",
    name: "Bluetooth Speaker",
    category: "Audio",
    price: 80,
    rating: 4.2,
  },
  {
    id: "p3",
    name: "Smart Watch",
    category: "Wearables",
    price: 140,
    rating: 4.5,
  },
  {
    id: "p4",
    name: "Running Shoes",
    category: "Fitness",
    price: 90,
    rating: 4.7,
  },
  {
    id: "p5",
    name: "Studio Headphones",
    category: "Audio",
    price: 220,
    rating: 4.9,
  },
];

const INITIAL_SIGNALS = {
  preferredCategory: "Audio",
  maxPrice: 150,
  minRating: 4,
};

const INITIAL_RULES = [
  {
    id: "category",
    label: "Preferred category",
    enabled: true,
    weight: 3,
    signal: "preferredCategory",
    productField: "category",
    operator: "equals",
  },
  {
    id: "price",
    label: "Maximum price",
    enabled: true,
    weight: 2,
    signal: "maxPrice",
    productField: "price",
    operator: "lte",
  },
  {
    id: "rating",
    label: "Minimum rating",
    enabled: true,
    weight: 1,
    signal: "minRating",
    productField: "rating",
    operator: "gte",
  },
];

function hasUsableSignal(value, operator) {
  if (operator === "equals") {
    return typeof value === "string" && value.trim().length > 0;
  }

  return (
    value !== null &&
    value !== undefined &&
    value !== "" &&
    Number.isFinite(Number(value))
  );
}

function ruleMatches(product, signalValue, rule) {
  const productValue = product[rule.productField];

  if (productValue === null || productValue === undefined) {
    return false;
  }

  switch (rule.operator) {
    case "equals":
      return (
        String(productValue).toLowerCase() ===
        String(signalValue).trim().toLowerCase()
      );

    case "lte":
      return (
        Number.isFinite(Number(productValue)) &&
        Number(productValue) <= Number(signalValue)
      );

    case "gte":
      return (
        Number.isFinite(Number(productValue)) &&
        Number(productValue) >= Number(signalValue)
      );

    default:
      return false;
  }
}

export function evaluateRecommendations(products, signals, rules) {
  if (!Array.isArray(products) || !Array.isArray(rules)) {
    return [];
  }

  const recommendations = [];

  for (const product of products) {
    const matchedRules = [];
    let score = 0;

    for (const rule of rules) {
      if (!rule || rule.enabled !== true) {
        continue;
      }

      const signalValue = signals?.[rule.signal];

      if (!hasUsableSignal(signalValue, rule.operator)) {
        continue;
      }

      const weight = Number(rule.weight);

      if (!Number.isFinite(weight) || weight < 0) {
        continue;
      }

      if (ruleMatches(product, signalValue, rule)) {
        matchedRules.push(rule.label);
        score += weight;
      }
    }

    if (matchedRules.length > 0) {
      recommendations.push({
        ...product,
        score,
        matchedRules,
      });
    }
  }

  return recommendations.sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score;
    }

    if (b.rating !== a.rating) {
      return b.rating - a.rating;
    }

    return a.name.localeCompare(b.name);
  });
}

const styles = {
  page: {
    minHeight: "100vh",
    padding: "32px 20px",
    background: "#f4f6fa",
    color: "#182230",
    fontFamily: "Inter, system-ui, sans-serif",
  },
  container: {
    maxWidth: 1050,
    margin: "0 auto",
  },
  header: {
    marginBottom: 24,
  },
  title: {
    margin: "0 0 8px",
    fontSize: 28,
    fontWeight: 750,
  },
  muted: {
    color: "#667085",
    margin: 0,
    lineHeight: 1.5,
  },
  panel: {
    background: "#ffffff",
    border: "1px solid #e3e8ef",
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: 700,
    margin: "0 0 16px",
  },
  fieldGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
    gap: 16,
  },
  field: {
    display: "flex",
    flexDirection: "column",
    gap: 7,
    fontSize: 13,
    fontWeight: 650,
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    border: "1px solid #cbd5e1",
    borderRadius: 7,
    padding: "10px 11px",
    fontSize: 14,
    color: "#182230",
    background: "#fff",
  },
  ruleList: {
    display: "grid",
    gap: 12,
  },
  rule: {
    display: "grid",
    gridTemplateColumns: "minmax(160px, 1fr) 130px",
    alignItems: "center",
    gap: 16,
    padding: 13,
    border: "1px solid #e3e8ef",
    borderRadius: 9,
  },
  ruleName: {
    display: "flex",
    alignItems: "center",
    gap: 9,
    fontWeight: 650,
    fontSize: 14,
  },
  weightField: {
    display: "flex",
    flexDirection: "column",
    gap: 5,
    fontSize: 12,
    color: "#667085",
  },
  resultsHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    flexWrap: "wrap",
    marginBottom: 14,
  },
  count: {
    fontSize: 13,
    color: "#667085",
  },
  productList: {
    display: "grid",
    gap: 12,
  },
  product: {
    border: "1px solid #e3e8ef",
    borderRadius: 10,
    padding: 16,
    background: "#fff",
  },
  productTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12,
    flexWrap: "wrap",
  },
  productName: {
    fontSize: 16,
    fontWeight: 700,
    margin: "0 0 5px",
  },
  productMeta: {
    fontSize: 13,
    color: "#667085",
  },
  score: {
    fontSize: 13,
    fontWeight: 750,
    color: "#175cd3",
    background: "#eff6ff",
    padding: "7px 10px",
    borderRadius: 7,
    whiteSpace: "nowrap",
  },
  explanation: {
    marginTop: 13,
    paddingTop: 12,
    borderTop: "1px solid #edf0f4",
  },
  explanationTitle: {
    fontSize: 12,
    fontWeight: 750,
    marginBottom: 8,
  },
  tags: {
    display: "flex",
    flexWrap: "wrap",
    gap: 7,
  },
  tag: {
    fontSize: 12,
    color: "#344054",
    background: "#f2f4f7",
    padding: "5px 8px",
    borderRadius: 6,
  },
  empty: {
    padding: 28,
    textAlign: "center",
    border: "1px dashed #cbd5e1",
    borderRadius: 10,
    color: "#667085",
  },
};

export function App() {
  const [signals, setSignals] = useState(INITIAL_SIGNALS);
  const [rules, setRules] = useState(INITIAL_RULES);

  const recommendations = useMemo(
    () => evaluateRecommendations(PRODUCTS, signals, rules),
    [signals, rules],
  );

  function updateSignal(key, value) {
    setSignals((current) => ({
      ...current,
      [key]: value,
    }));
  }

  function updateRule(ruleId, updates) {
    setRules((current) =>
      current.map((rule) =>
        rule.id === ruleId ? { ...rule, ...updates } : rule,
      ),
    );
  }

  return (
    <main style={styles.page}>
      <div style={styles.container}>
        <header style={styles.header}>
          <h1 style={styles.title}>Recommendation Rules Studio</h1>
          <p style={styles.muted}>
            Configure user signals and recommendation rules to see why products
            are recommended.
          </p>
        </header>

        <section style={styles.panel} aria-labelledby="signals-heading">
          <h2 id="signals-heading" style={styles.sectionTitle}>
            User preference signals
          </h2>

          <div style={styles.fieldGrid}>
            <label style={styles.field}>
              Preferred category
              <select
                aria-label="Preferred category"
                style={styles.input}
                value={signals.preferredCategory}
                onChange={(event) =>
                  updateSignal("preferredCategory", event.target.value)
                }
              >
                <option value="">Any category</option>
                <option value="Audio">Audio</option>
                <option value="Wearables">Wearables</option>
                <option value="Fitness">Fitness</option>
              </select>
            </label>

            <label style={styles.field}>
              Maximum price
              <input
                aria-label="Maximum price"
                style={styles.input}
                type="number"
                min="0"
                value={signals.maxPrice ?? ""}
                onChange={(event) =>
                  updateSignal(
                    "maxPrice",
                    event.target.value === ""
                      ? null
                      : Number(event.target.value),
                  )
                }
              />
            </label>

            <label style={styles.field}>
              Minimum rating
              <input
                aria-label="Minimum rating"
                style={styles.input}
                type="number"
                min="0"
                max="5"
                step="0.1"
                value={signals.minRating ?? ""}
                onChange={(event) =>
                  updateSignal(
                    "minRating",
                    event.target.value === ""
                      ? null
                      : Number(event.target.value),
                  )
                }
              />
            </label>
          </div>
        </section>

        <section style={styles.panel} aria-labelledby="rules-heading">
          <h2 id="rules-heading" style={styles.sectionTitle}>
            Recommendation rules
          </h2>

          <div style={styles.ruleList}>
            {rules.map((rule) => (
              <div key={rule.id} style={styles.rule}>
                <label style={styles.ruleName}>
                  <input
                    type="checkbox"
                    aria-label={`${rule.label} rule`}
                    checked={rule.enabled}
                    onChange={(event) =>
                      updateRule(rule.id, {
                        enabled: event.target.checked,
                      })
                    }
                  />
                  {rule.label}
                </label>

                <label style={styles.weightField}>
                  Rule weight
                  <input
                    type="number"
                    aria-label={`${rule.label} weight`}
                    min="0"
                    step="1"
                    style={styles.input}
                    value={rule.weight}
                    onChange={(event) =>
                      updateRule(rule.id, {
                        weight: Math.max(0, Number(event.target.value) || 0),
                      })
                    }
                  />
                </label>
              </div>
            ))}
          </div>
        </section>

        <section style={styles.panel} aria-labelledby="results-heading">
          <div style={styles.resultsHeader}>
            <h2 id="results-heading" style={styles.sectionTitle}>
              Recommended products
            </h2>
            <span style={styles.count}>
              {recommendations.length} recommendations
            </span>
          </div>

          {recommendations.length === 0 ? (
            <div style={styles.empty} role="status">
              No products match the enabled recommendation rules.
              <p style={styles.muted}>
                Try changing your preference signals or enabling more rules.
              </p>
            </div>
          ) : (
            <div style={styles.productList}>
              {recommendations.map((product) => (
                <article
                  key={product.id}
                  style={styles.product}
                  aria-label={product.name}
                >
                  <div style={styles.productTop}>
                    <div>
                      <h3 style={styles.productName}>{product.name}</h3>
                      <div style={styles.productMeta}>
                        {product.category} · ${product.price} · ★{" "}
                        {product.rating.toFixed(1)}
                      </div>
                    </div>

                    <div style={styles.score}>
                      Recommendation score: {product.score}
                    </div>
                  </div>

                  <div style={styles.explanation}>
                    <div style={styles.explanationTitle}>Matched rules</div>
                    <div style={styles.tags}>
                      {product.matchedRules.map((label) => (
                        <span key={label} style={styles.tag}>
                          {label}
                        </span>
                      ))}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
