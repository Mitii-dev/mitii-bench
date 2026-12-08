import { useMemo, useState } from "react";

export const DEFAULT_RULES = [
  {
    id: "high-amount",
    name: "High transaction amount",
    description:
      "Flags transactions that meet or exceed the configured amount.",
    type: "amount",
    enabled: true,
    threshold: 1000,
    weight: 35,
  },
  {
    id: "velocity",
    name: "Transaction velocity",
    description: "Flags transactions with unusually high recent activity.",
    type: "velocity",
    enabled: true,
    threshold: 3,
    weight: 25,
  },
  {
    id: "international",
    name: "International transaction",
    description: "Flags transactions originating outside the US.",
    type: "international",
    enabled: true,
    weight: 20,
  },
  {
    id: "new-device",
    name: "New device",
    description: "Flags transactions made using a previously unseen device.",
    type: "new-device",
    enabled: true,
    weight: 20,
  },
];

export const SAMPLE_TRANSACTIONS = [
  {
    id: "TXN-1042",
    merchant: "Northstar Electronics",
    amount: 2450,
    currency: "USD",
    country: "US",
    recentTransactions: 4,
    newDevice: true,
  },
  {
    id: "TXN-1043",
    merchant: "Green Basket Market",
    amount: 84.5,
    currency: "USD",
    country: "US",
    recentTransactions: 1,
    newDevice: false,
  },
  {
    id: "TXN-1044",
    merchant: "Alpine Travel",
    amount: 780,
    currency: "USD",
    country: "GB",
    recentTransactions: 2,
    newDevice: false,
  },
  {
    id: "TXN-1045",
    merchant: "Metro Digital Store",
    amount: 125,
    currency: "USD",
    country: "US",
    recentTransactions: 5,
    newDevice: true,
  },
];

function clampWeight(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) return 0;

  return Math.max(0, Math.min(100, Math.round(number)));
}

export function evaluateTransaction(transaction, rules) {
  const triggeredSignals = [];

  rules.forEach((rule) => {
    if (!rule.enabled) return;

    let triggered = false;
    let reason = "";

    switch (rule.type) {
      case "amount": {
        const threshold = Math.max(0, Number(rule.threshold) || 0);
        triggered = transaction.amount >= threshold;

        if (triggered) {
          reason = `Transaction amount ${transaction.currency} ${transaction.amount.toLocaleString()} meets or exceeds the threshold of ${transaction.currency} ${threshold.toLocaleString()}.`;
        }
        break;
      }

      case "velocity": {
        const threshold = Math.max(0, Number(rule.threshold) || 0);
        triggered = transaction.recentTransactions >= threshold;

        if (triggered) {
          reason = `${transaction.recentTransactions} recent transactions meet or exceed the configured threshold of ${threshold}.`;
        }
        break;
      }

      case "international": {
        triggered = transaction.country !== "US";

        if (triggered) {
          reason = `Transaction originated from ${transaction.country}, outside the configured domestic country (US).`;
        }
        break;
      }

      case "new-device": {
        triggered = Boolean(transaction.newDevice);

        if (triggered) {
          reason = "The transaction was initiated using a new device.";
        }
        break;
      }

      default:
        break;
    }

    if (triggered) {
      triggeredSignals.push({
        ruleId: rule.id,
        name: rule.name,
        weight: clampWeight(rule.weight),
        reason,
      });
    }
  });

  const rawScore = triggeredSignals.reduce(
    (total, signal) => total + signal.weight,
    0,
  );

  const score = Math.min(100, rawScore);

  let riskLevel = "Low";

  if (score >= 60) {
    riskLevel = "High";
  } else if (score >= 30) {
    riskLevel = "Medium";
  }

  return {
    score,
    riskLevel,
    triggeredSignals,
  };
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f4f6fa",
    color: "#182230",
    padding: "32px 20px",
    fontFamily: "Inter, system-ui, sans-serif",
  },
  container: {
    maxWidth: 1080,
    margin: "0 auto",
  },
  header: {
    marginBottom: 24,
  },
  eyebrow: {
    color: "#64748b",
    fontSize: 12,
    fontWeight: 700,
    letterSpacing: 1.5,
    textTransform: "uppercase",
  },
  title: {
    fontSize: 28,
    margin: "8px 0",
  },
  subtitle: {
    color: "#64748b",
    margin: 0,
    lineHeight: 1.5,
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
    gap: 20,
    alignItems: "start",
  },
  card: {
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: 14,
    padding: 20,
    boxShadow: "0 3px 12px rgba(15, 23, 42, 0.04)",
  },
  sectionTitle: {
    fontSize: 16,
    margin: "0 0 16px",
  },
  field: {
    display: "flex",
    flexDirection: "column",
    gap: 7,
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: 600,
    color: "#475569",
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    border: "1px solid #cbd5e1",
    borderRadius: 8,
    padding: "10px 12px",
    fontSize: 14,
    background: "#fff",
    color: "#182230",
  },
  transactionDetails: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 12,
    marginTop: 18,
  },
  detail: {
    background: "#f8fafc",
    borderRadius: 8,
    padding: 12,
  },
  detailLabel: {
    color: "#64748b",
    fontSize: 11,
    display: "block",
    marginBottom: 5,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: 700,
  },
  rule: {
    padding: "15px 0",
    borderBottom: "1px solid #edf0f4",
  },
  ruleHeader: {
    display: "flex",
    justifyContent: "space-between",
    gap: 12,
    alignItems: "center",
  },
  ruleName: {
    fontSize: 14,
    fontWeight: 700,
  },
  ruleDescription: {
    color: "#64748b",
    fontSize: 12,
    lineHeight: 1.5,
    margin: "6px 0 12px",
  },
  ruleControls: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 12,
  },
  checkbox: {
    width: 17,
    height: 17,
    accentColor: "#2563eb",
  },
  resultHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  score: {
    fontSize: 42,
    fontWeight: 800,
    margin: "12px 0 4px",
  },
  signal: {
    border: "1px solid #e2e8f0",
    borderRadius: 10,
    padding: 14,
    marginTop: 12,
  },
  signalTitle: {
    display: "flex",
    justifyContent: "space-between",
    gap: 10,
    fontSize: 13,
    fontWeight: 700,
  },
  signalReason: {
    color: "#64748b",
    fontSize: 12,
    lineHeight: 1.5,
    margin: "8px 0 0",
  },
  empty: {
    padding: 18,
    background: "#f8fafc",
    color: "#64748b",
    borderRadius: 10,
    fontSize: 13,
    lineHeight: 1.5,
  },
};

function riskColor(level) {
  if (level === "High") return "#dc2626";
  if (level === "Medium") return "#d97706";
  return "#16a34a";
}

export function App() {
  const [transactions] = useState(SAMPLE_TRANSACTIONS);
  const [selectedId, setSelectedId] = useState(SAMPLE_TRANSACTIONS[0].id);
  const [rules, setRules] = useState(DEFAULT_RULES);

  const selectedTransaction =
    transactions.find((transaction) => transaction.id === selectedId) ??
    transactions[0];

  const evaluation = useMemo(
    () => evaluateTransaction(selectedTransaction, rules),
    [selectedTransaction, rules],
  );

  function updateRule(ruleId, changes) {
    setRules((currentRules) =>
      currentRules.map((rule) =>
        rule.id === ruleId ? { ...rule, ...changes } : rule,
      ),
    );
  }

  return (
    <main style={styles.page}>
      <div style={styles.container} data-testid="fraud-rule-simulator">
        <header style={styles.header}>
          <div style={styles.eyebrow}>Risk intelligence / Rule engine</div>
          <h1 style={styles.title}>Fraud Detection Simulator</h1>
          <p style={styles.subtitle}>
            Configure detection rules, evaluate transactions, and inspect the
            signals contributing to each risk score.
          </p>
        </header>

        <div style={styles.grid}>
          <section style={styles.card}>
            <h2 style={styles.sectionTitle}>Transaction details</h2>

            <div style={styles.field}>
              <label htmlFor="transaction-select" style={styles.label}>
                Transaction
              </label>
              <select
                id="transaction-select"
                aria-label="Transaction"
                value={selectedId}
                onChange={(event) => setSelectedId(event.target.value)}
                style={styles.input}
              >
                {transactions.map((transaction) => (
                  <option key={transaction.id} value={transaction.id}>
                    {transaction.id} — {transaction.merchant}
                  </option>
                ))}
              </select>
            </div>

            <div style={styles.transactionDetails}>
              <div style={styles.detail}>
                <span style={styles.detailLabel}>Merchant</span>
                <span style={styles.detailValue}>
                  {selectedTransaction.merchant}
                </span>
              </div>

              <div style={styles.detail}>
                <span style={styles.detailLabel}>Amount</span>
                <span style={styles.detailValue}>
                  {selectedTransaction.currency}{" "}
                  {selectedTransaction.amount.toLocaleString()}
                </span>
              </div>

              <div style={styles.detail}>
                <span style={styles.detailLabel}>Country</span>
                <span style={styles.detailValue}>
                  {selectedTransaction.country}
                </span>
              </div>

              <div style={styles.detail}>
                <span style={styles.detailLabel}>Recent transactions</span>
                <span style={styles.detailValue}>
                  {selectedTransaction.recentTransactions}
                </span>
              </div>

              <div style={styles.detail}>
                <span style={styles.detailLabel}>Device status</span>
                <span style={styles.detailValue}>
                  {selectedTransaction.newDevice
                    ? "New device"
                    : "Known device"}
                </span>
              </div>

              <div style={styles.detail}>
                <span style={styles.detailLabel}>Transaction ID</span>
                <span style={styles.detailValue}>{selectedTransaction.id}</span>
              </div>
            </div>
          </section>

          <section style={styles.card}>
            <h2 style={styles.sectionTitle}>Detection rules</h2>

            {rules.map((rule) => (
              <div key={rule.id} style={styles.rule}>
                <div style={styles.ruleHeader}>
                  <span style={styles.ruleName}>{rule.name}</span>

                  <label
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 7,
                      fontSize: 12,
                      color: "#475569",
                    }}
                  >
                    <input
                      type="checkbox"
                      aria-label={`Enable ${rule.name}`}
                      checked={rule.enabled}
                      onChange={(event) =>
                        updateRule(rule.id, { enabled: event.target.checked })
                      }
                      style={styles.checkbox}
                    />
                    Enabled
                  </label>
                </div>

                <p style={styles.ruleDescription}>{rule.description}</p>

                <div style={styles.ruleControls}>
                  {rule.type === "amount" && (
                    <div style={styles.field}>
                      <label htmlFor="amount-threshold" style={styles.label}>
                        Amount threshold
                      </label>
                      <input
                        id="amount-threshold"
                        type="number"
                        min="0"
                        aria-label="Amount threshold"
                        value={rule.threshold}
                        onChange={(event) =>
                          updateRule(rule.id, {
                            threshold: Math.max(
                              0,
                              Number(event.target.value) || 0,
                            ),
                          })
                        }
                        style={styles.input}
                      />
                    </div>
                  )}

                  {rule.type === "velocity" && (
                    <div style={styles.field}>
                      <label htmlFor="velocity-threshold" style={styles.label}>
                        Velocity threshold
                      </label>
                      <input
                        id="velocity-threshold"
                        type="number"
                        min="0"
                        aria-label="Velocity threshold"
                        value={rule.threshold}
                        onChange={(event) =>
                          updateRule(rule.id, {
                            threshold: Math.max(
                              0,
                              Number(event.target.value) || 0,
                            ),
                          })
                        }
                        style={styles.input}
                      />
                    </div>
                  )}

                  <div style={styles.field}>
                    <label htmlFor={`weight-${rule.id}`} style={styles.label}>
                      {rule.name} weight
                    </label>
                    <input
                      id={`weight-${rule.id}`}
                      type="number"
                      min="0"
                      max="100"
                      aria-label={`${rule.name} weight`}
                      value={rule.weight}
                      onChange={(event) =>
                        updateRule(rule.id, {
                          weight: clampWeight(event.target.value),
                        })
                      }
                      style={styles.input}
                    />
                  </div>
                </div>
              </div>
            ))}
          </section>

          <section style={{ ...styles.card, gridColumn: "1 / -1" }}>
            <div style={styles.resultHeader}>
              <h2 style={styles.sectionTitle}>Risk evaluation</h2>
              <span
                style={{
                  color: riskColor(evaluation.riskLevel),
                  background: `${riskColor(evaluation.riskLevel)}15`,
                  borderRadius: 20,
                  padding: "6px 12px",
                  fontSize: 12,
                  fontWeight: 800,
                }}
                data-testid="risk-level"
              >
                {evaluation.riskLevel} risk
              </span>
            </div>

            <div
              style={styles.score}
              data-testid="risk-score"
              aria-live="polite"
            >
              {evaluation.score}
              <span style={{ fontSize: 17, color: "#64748b" }}>/100</span>
            </div>

            <p style={styles.subtitle}>
              {evaluation.triggeredSignals.length} risk signal
              {evaluation.triggeredSignals.length === 1 ? "" : "s"} triggered
              for {selectedTransaction.id}.
            </p>

            <h3 style={{ fontSize: 14, margin: "24px 0 8px" }}>
              Triggered risk signals
            </h3>

            {evaluation.triggeredSignals.length === 0 ? (
              <div style={styles.empty} role="status">
                No risk signals triggered. No enabled rule matched this
                transaction.
              </div>
            ) : (
              evaluation.triggeredSignals.map((signal) => (
                <article key={signal.ruleId} style={styles.signal}>
                  <div style={styles.signalTitle}>
                    <span>{signal.name}</span>
                    <span>+{signal.weight} points</span>
                  </div>
                  <p style={styles.signalReason}>{signal.reason}</p>
                </article>
              ))
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
