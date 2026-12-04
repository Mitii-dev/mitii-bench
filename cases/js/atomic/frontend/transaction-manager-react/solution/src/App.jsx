import { useReducer, useState } from "react";

const MAX_TRANSACTION_DEPTH = 3;

const INITIAL_BALANCES = {
  alice: 10000,
  bob: 10000,
  carol: 10000,
};

const ACCOUNT_NAMES = {
  alice: "Alice",
  bob: "Bob",
  carol: "Carol",
};

const initialState = {
  committedBalances: { ...INITIAL_BALANCES },
  workingBalances: { ...INITIAL_BALANCES },
  transactions: [],
  status: "No active transaction. Begin a transaction to start.",
};

function formatMoney(cents) {
  return `$${(cents / 100).toFixed(2)}`;
}

function transactionReducer(state, action) {
  switch (action.type) {
    case "BEGIN_TRANSACTION": {
      if (state.transactions.length >= MAX_TRANSACTION_DEPTH) {
        return {
          ...state,
          status: `Maximum transaction depth of ${MAX_TRANSACTION_DEPTH} reached.`,
        };
      }

      const isOuter = state.transactions.length === 0;
      const snapshot = { ...state.workingBalances };

      return {
        ...state,
        transactions: [
          ...state.transactions,
          {
            snapshot,
            level: state.transactions.length + 1,
          },
        ],
        status: isOuter
          ? "Outer transaction started."
          : `Nested transaction started at depth ${state.transactions.length + 1}.`,
      };
    }

    case "COMMIT_TRANSACTION": {
      if (state.transactions.length === 0) {
        return {
          ...state,
          status: "Cannot commit: no active transaction.",
        };
      }

      if (state.transactions.length > 1) {
        const nextDepth = state.transactions.length - 1;

        return {
          ...state,
          transactions: state.transactions.slice(0, -1),
          status: `Nested transaction committed. Parent transaction remains active at depth ${nextDepth}.`,
        };
      }

      return {
        ...state,
        committedBalances: { ...state.workingBalances },
        transactions: [],
        status: "Outer transaction committed. All changes are now permanent.",
      };
    }

    case "ROLLBACK_TRANSACTION": {
      if (state.transactions.length === 0) {
        return {
          ...state,
          status: "Cannot roll back: no active transaction.",
        };
      }

      const currentFrame = state.transactions[state.transactions.length - 1];

      if (state.transactions.length > 1) {
        const nextDepth = state.transactions.length - 1;

        return {
          ...state,
          workingBalances: { ...currentFrame.snapshot },
          transactions: state.transactions.slice(0, -1),
          status: `Nested transaction rolled back. Parent transaction remains active at depth ${nextDepth}.`,
        };
      }

      return {
        ...state,
        workingBalances: { ...currentFrame.snapshot },
        transactions: [],
        status:
          "Outer transaction rolled back. All uncommitted changes were discarded.",
      };
    }

    case "TRANSFER": {
      if (state.transactions.length === 0) {
        return {
          ...state,
          status: "Transfer rejected: begin a transaction first.",
        };
      }

      const { from, to, amountCents } = action;

      if (
        !Object.hasOwn(ACCOUNT_NAMES, from) ||
        !Object.hasOwn(ACCOUNT_NAMES, to)
      ) {
        return {
          ...state,
          status: "Transfer rejected: select valid accounts.",
        };
      }

      if (from === to) {
        return {
          ...state,
          status: "Transfer rejected: source and destination must differ.",
        };
      }

      if (!Number.isSafeInteger(amountCents) || amountCents <= 0) {
        return {
          ...state,
          status: "Transfer rejected: enter a valid positive amount.",
        };
      }

      if (state.workingBalances[from] < amountCents) {
        return {
          ...state,
          status: `Transfer rejected: insufficient funds in ${ACCOUNT_NAMES[from]}.`,
        };
      }

      return {
        ...state,
        workingBalances: {
          ...state.workingBalances,
          [from]: state.workingBalances[from] - amountCents,
          [to]: state.workingBalances[to] + amountCents,
        },
        status: `Transferred ${formatMoney(amountCents)} from ${ACCOUNT_NAMES[from]} to ${ACCOUNT_NAMES[to]}.`,
      };
    }

    default:
      return state;
  }
}

function parseAmountToCents(value) {
  const normalized = value.trim();

  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
    return null;
  }

  const amount = Number(normalized);

  if (!Number.isFinite(amount) || amount <= 0) {
    return null;
  }

  const cents = Math.round(amount * 100);

  return Number.isSafeInteger(cents) && cents > 0 ? cents : null;
}

export function App() {
  const [state, dispatch] = useReducer(transactionReducer, initialState);

  const [from, setFrom] = useState("alice");
  const [to, setTo] = useState("bob");
  const [amount, setAmount] = useState("");

  function handleTransfer(event) {
    event.preventDefault();

    const amountCents = parseAmountToCents(amount);

    if (amountCents === null) {
      dispatch({
        type: "TRANSFER",
        from,
        to,
        amountCents: 0,
      });
      return;
    }

    dispatch({
      type: "TRANSFER",
      from,
      to,
      amountCents,
    });
  }

  return (
    <main style={styles.page}>
      <div style={styles.container}>
        <header style={styles.header}>
          <p style={styles.eyebrow}>State management / React</p>
          <h1>Transaction Manager</h1>
          <p>
            Explore transaction boundaries, nested savepoints, commit, rollback,
            and recovery from failed transfers.
          </p>
        </header>

        <section style={styles.panel}>
          <div style={styles.transactionHeader}>
            <div>
              <h2>Transaction controls</h2>
              <p style={styles.muted}>
                Maximum nesting depth: {MAX_TRANSACTION_DEPTH}
              </p>
            </div>

            <div style={styles.depthBadge}>
              Depth:{" "}
              <strong data-testid="transaction-depth">
                {state.transactions.length}
              </strong>
            </div>
          </div>

          <div style={styles.buttonRow}>
            <button
              type="button"
              data-testid="begin-transaction"
              onClick={() => dispatch({ type: "BEGIN_TRANSACTION" })}
              disabled={state.transactions.length >= MAX_TRANSACTION_DEPTH}
              style={styles.primaryButton}
            >
              Begin transaction
            </button>

            <button
              type="button"
              data-testid="commit-transaction"
              onClick={() => dispatch({ type: "COMMIT_TRANSACTION" })}
              disabled={state.transactions.length === 0}
              style={styles.secondaryButton}
            >
              Commit
            </button>

            <button
              type="button"
              data-testid="rollback-transaction"
              onClick={() => dispatch({ type: "ROLLBACK_TRANSACTION" })}
              disabled={state.transactions.length === 0}
              style={styles.dangerButton}
            >
              Rollback
            </button>
          </div>

          <p
            data-testid="transaction-status"
            role="status"
            aria-live="polite"
            style={styles.status}
          >
            {state.status}
          </p>
        </section>

        <section style={styles.panel}>
          <h2>Account balances</h2>
          <p style={styles.muted}>
            Working balances reflect uncommitted changes. Committed balances
            show the last successful outer commit.
          </p>

          <div style={styles.accountGrid}>
            {Object.entries(ACCOUNT_NAMES).map(([accountId, name]) => (
              <article key={accountId} style={styles.accountCard}>
                <h3>{name}</h3>

                <div style={styles.balanceRow}>
                  <span>Working balance</span>
                  <strong data-testid={`working-balance-${accountId}`}>
                    {formatMoney(state.workingBalances[accountId])}
                  </strong>
                </div>

                <div style={styles.balanceRow}>
                  <span>Committed balance</span>
                  <strong data-testid={`committed-balance-${accountId}`}>
                    {formatMoney(state.committedBalances[accountId])}
                  </strong>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section style={styles.panel}>
          <h2>Transfer funds</h2>
          <p style={styles.muted}>
            Transfers require an active transaction. Failed transfers leave the
            current transaction available for recovery.
          </p>

          <form
            data-testid="transfer-form"
            onSubmit={handleTransfer}
            style={styles.form}
          >
            <div style={styles.field}>
              <label htmlFor="transfer-from">From account</label>
              <select
                id="transfer-from"
                data-testid="transfer-from"
                value={from}
                onChange={(event) => setFrom(event.target.value)}
                style={styles.input}
              >
                {Object.entries(ACCOUNT_NAMES).map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </div>

            <div style={styles.field}>
              <label htmlFor="transfer-to">To account</label>
              <select
                id="transfer-to"
                data-testid="transfer-to"
                value={to}
                onChange={(event) => setTo(event.target.value)}
                style={styles.input}
              >
                {Object.entries(ACCOUNT_NAMES).map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </div>

            <div style={styles.field}>
              <label htmlFor="transfer-amount">Amount ($)</label>
              <input
                id="transfer-amount"
                data-testid="transfer-amount"
                type="number"
                min="0.01"
                step="0.01"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder="0.00"
                style={styles.input}
              />
            </div>

            <button
              type="submit"
              data-testid="transfer-submit"
              style={styles.primaryButton}
            >
              Transfer funds
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    padding: "36px 18px",
    background: "#f1f5f9",
    color: "#0f172a",
    fontFamily: "Inter, system-ui, sans-serif",
  },
  container: {
    maxWidth: "950px",
    margin: "0 auto",
  },
  header: {
    marginBottom: "26px",
  },
  eyebrow: {
    color: "#64748b",
    fontSize: "12px",
    fontWeight: 800,
    letterSpacing: "1.4px",
    textTransform: "uppercase",
  },
  panel: {
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "12px",
    padding: "20px",
    marginBottom: "18px",
  },
  transactionHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "12px",
    flexWrap: "wrap",
  },
  depthBadge: {
    background: "#eff6ff",
    border: "1px solid #bfdbfe",
    borderRadius: "8px",
    padding: "9px 12px",
    fontSize: "13px",
  },
  buttonRow: {
    display: "flex",
    gap: "10px",
    flexWrap: "wrap",
    marginTop: "14px",
  },
  primaryButton: {
    padding: "11px 15px",
    border: "none",
    borderRadius: "7px",
    background: "#1d4ed8",
    color: "#ffffff",
    fontWeight: 700,
    cursor: "pointer",
  },
  secondaryButton: {
    padding: "11px 15px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    background: "#ffffff",
    color: "#0f172a",
    fontWeight: 700,
    cursor: "pointer",
  },
  dangerButton: {
    padding: "11px 15px",
    border: "1px solid #fecaca",
    borderRadius: "7px",
    background: "#fff",
    color: "#b91c1c",
    fontWeight: 700,
    cursor: "pointer",
  },
  status: {
    margin: "18px 0 0",
    padding: "12px",
    background: "#f8fafc",
    borderRadius: "8px",
    color: "#334155",
    fontSize: "13px",
    lineHeight: 1.5,
  },
  muted: {
    color: "#64748b",
    fontSize: "13px",
    lineHeight: 1.5,
  },
  accountGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "12px",
    marginTop: "16px",
  },
  accountCard: {
    padding: "16px",
    border: "1px solid #e2e8f0",
    borderRadius: "9px",
    background: "#f8fafc",
  },
  balanceRow: {
    display: "flex",
    justifyContent: "space-between",
    gap: "10px",
    paddingTop: "10px",
    fontSize: "13px",
  },
  form: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
    gap: "12px",
    alignItems: "end",
    marginTop: "16px",
  },
  field: {
    display: "grid",
    gap: "7px",
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "10px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    background: "#ffffff",
    fontSize: "14px",
  },
};
