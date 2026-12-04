import { useMemo, useState } from "react";

const USERS = [
  { id: "alice", name: "Alice Morgan", roles: ["Editor", "Auditor"] },
  { id: "bob", name: "Bob Chen", roles: ["Viewer"] },
  { id: "charlie", name: "Charlie Davis", roles: [] },
  { id: "dana", name: "Dana Wilson", roles: ["Editor", "Restricted"] },
];

const ROLES = ["Admin", "Editor", "Auditor", "Viewer", "Restricted"];

const RESOURCES = ["documents", "reports", "users"];
const ACTIONS = ["read", "create", "update", "delete"];

const POLICIES = {
  Admin: [{ resource: "*", action: "*", effect: "ALLOW" }],
  Editor: [
    { resource: "documents", action: "read", effect: "ALLOW" },
    { resource: "documents", action: "create", effect: "ALLOW" },
    { resource: "documents", action: "update", effect: "ALLOW" },
    { resource: "reports", action: "read", effect: "ALLOW" },
  ],
  Auditor: [
    { resource: "documents", action: "read", effect: "ALLOW" },
    { resource: "reports", action: "read", effect: "ALLOW" },
  ],
  Viewer: [{ resource: "documents", action: "read", effect: "ALLOW" }],
  Restricted: [
    { resource: "documents", action: "delete", effect: "DENY" },
    { resource: "users", action: "*", effect: "DENY" },
  ],
};

const initialAssignments = Object.fromEntries(
  USERS.map((user) => [user.id, [...user.roles]]),
);

function matchesRule(rule, resource, action) {
  const resourceMatches = rule.resource === "*" || rule.resource === resource;
  const actionMatches = rule.action === "*" || rule.action === action;

  return resourceMatches && actionMatches;
}

export function evaluatePolicy(roles, resource, action) {
  const matchingRules = roles.flatMap((role) =>
    (POLICIES[role] || [])
      .filter((rule) => matchesRule(rule, resource, action))
      .map((rule) => ({ ...rule, role })),
  );

  const denyRule = matchingRules.find((rule) => rule.effect === "DENY");

  if (denyRule) {
    return {
      decision: "DENY",
      reason: `Access denied because the ${denyRule.role} role has an explicit DENY rule for ${resource}:${action}. Explicit DENY overrides ALLOW permissions.`,
      matchedRole: denyRule.role,
      matchedEffect: "DENY",
    };
  }

  const allowRules = matchingRules.filter((rule) => rule.effect === "ALLOW");

  if (allowRules.length > 0) {
    const rolesText = allowRules.map((rule) => rule.role).join(", ");

    return {
      decision: "ALLOW",
      reason: `Access granted by the ${rolesText} role through an ALLOW rule for ${resource}:${action}. No matching DENY rule was found.`,
      matchedRole: allowRules[0].role,
      matchedEffect: "ALLOW",
    };
  }

  return {
    decision: "DENY",
    reason: `Access denied by default. None of the assigned roles (${roles.join(", ") || "none"}) grants ${action} access to ${resource}.`,
    matchedRole: null,
    matchedEffect: null,
  };
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f4f6fa",
    color: "#172033",
    padding: "32px 18px",
    fontFamily: "Inter, system-ui, sans-serif",
  },
  container: {
    maxWidth: 1080,
    margin: "0 auto",
  },
  header: {
    marginBottom: 26,
  },
  eyebrow: {
    color: "#64748b",
    fontSize: 12,
    fontWeight: 700,
    letterSpacing: 1.4,
    textTransform: "uppercase",
  },
  title: {
    margin: "8px 0",
    fontSize: 30,
    letterSpacing: -0.8,
  },
  subtitle: {
    color: "#64748b",
    margin: 0,
    lineHeight: 1.6,
  },
  panel: {
    background: "#fff",
    border: "1px solid #e2e8f0",
    borderRadius: 12,
    padding: 22,
    marginBottom: 18,
  },
  sectionTitle: {
    fontSize: 16,
    margin: "0 0 16px",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
    gap: 16,
  },
  label: {
    display: "grid",
    gap: 7,
    fontSize: 13,
    fontWeight: 600,
    color: "#475569",
  },
  select: {
    width: "100%",
    boxSizing: "border-box",
    padding: "11px 12px",
    border: "1px solid #cbd5e1",
    borderRadius: 8,
    background: "#fff",
    color: "#172033",
    fontSize: 14,
  },
  button: {
    border: 0,
    borderRadius: 8,
    background: "#3346a8",
    color: "#fff",
    padding: "12px 20px",
    fontWeight: 700,
    cursor: "pointer",
    marginTop: 18,
  },
  roleList: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
    gap: 10,
  },
  roleItem: {
    display: "flex",
    alignItems: "center",
    gap: 9,
    padding: 12,
    border: "1px solid #e2e8f0",
    borderRadius: 8,
    fontSize: 14,
  },
  result: {
    borderRadius: 10,
    padding: 18,
    border: "1px solid #e2e8f0",
    background: "#f8fafc",
  },
  resultTitle: {
    margin: "0 0 8px",
    fontSize: 13,
    color: "#64748b",
    fontWeight: 700,
    letterSpacing: 0.8,
  },
  decision: {
    fontSize: 27,
    fontWeight: 800,
    margin: "0 0 10px",
  },
  explanation: {
    margin: 0,
    color: "#475569",
    lineHeight: 1.65,
    fontSize: 14,
  },
};

export function App() {
  const [assignments, setAssignments] = useState(initialAssignments);
  const [selectedUser, setSelectedUser] = useState("alice");
  const [resource, setResource] = useState("documents");
  const [action, setAction] = useState("read");
  const [result, setResult] = useState(null);

  const user = useMemo(
    () => USERS.find((item) => item.id === selectedUser),
    [selectedUser],
  );

  const assignedRoles = assignments[selectedUser] || [];

  function toggleRole(role) {
    setAssignments((current) => {
      const existing = current[selectedUser] || [];
      const updated = existing.includes(role)
        ? existing.filter((item) => item !== role)
        : [...existing, role];

      return {
        ...current,
        [selectedUser]: updated,
      };
    });

    setResult(null);
  }

  function handleEvaluate() {
    setResult(evaluatePolicy(assignedRoles, resource, action));
  }

  return (
    <main style={styles.page} data-testid="rbac-simulator">
      <div style={styles.container}>
        <header style={styles.header}>
          <div style={styles.eyebrow}>Access control / Policy lab</div>
          <h1 style={styles.title}>RBAC Policy Simulator</h1>
          <p style={styles.subtitle}>
            Evaluate role assignments and understand why access is granted or
            denied.
          </p>
        </header>

        <section style={styles.panel}>
          <h2 style={styles.sectionTitle}>1. Evaluation context</h2>

          <div style={styles.grid}>
            <label style={styles.label}>
              User
              <select
                data-testid="user-select"
                style={styles.select}
                value={selectedUser}
                onChange={(event) => {
                  setSelectedUser(event.target.value);
                  setResult(null);
                }}
              >
                {USERS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>

            <label style={styles.label}>
              Resource
              <select
                data-testid="resource-select"
                style={styles.select}
                value={resource}
                onChange={(event) => {
                  setResource(event.target.value);
                  setResult(null);
                }}
              >
                {RESOURCES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>

            <label style={styles.label}>
              Action
              <select
                data-testid="action-select"
                style={styles.select}
                value={action}
                onChange={(event) => {
                  setAction(event.target.value);
                  setResult(null);
                }}
              >
                {ACTIONS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <button
            type="button"
            data-testid="evaluate-button"
            style={styles.button}
            onClick={handleEvaluate}
          >
            Evaluate access
          </button>
        </section>

        <section style={styles.panel} data-testid="role-assignment">
          <h2 style={styles.sectionTitle}>
            2. Role assignments for {user.name}
          </h2>

          <p style={{ ...styles.subtitle, marginBottom: 16 }}>
            Select the roles assigned to this user. Changes apply to the next
            evaluation.
          </p>

          <div style={styles.roleList}>
            {ROLES.map((role) => (
              <label key={role} style={styles.roleItem}>
                <input
                  type="checkbox"
                  aria-label={role}
                  checked={assignedRoles.includes(role)}
                  onChange={() => toggleRole(role)}
                />
                <span>{role}</span>
              </label>
            ))}
          </div>
        </section>

        <section style={styles.panel}>
          <h2 style={styles.sectionTitle}>3. Policy decision</h2>

          {result ? (
            <div
              style={styles.result}
              aria-live="polite"
              data-testid="decision-result"
              data-decision={result.decision}
            >
              <p style={styles.resultTitle}>ACCESS DECISION</p>
              <p
                style={{
                  ...styles.decision,
                  color: result.decision === "ALLOW" ? "#16804a" : "#c03945",
                }}
              >
                {result.decision}
              </p>
              <p style={styles.explanation} data-testid="decision-explanation">
                {result.reason}
              </p>
            </div>
          ) : (
            <p style={styles.subtitle} data-testid="decision-empty">
              Select an evaluation context and evaluate access to see the policy
              decision.
            </p>
          )}
        </section>

        <section style={styles.panel}>
          <h2 style={styles.sectionTitle}>Policy precedence</h2>
          <ol style={{ color: "#475569", lineHeight: 1.9, fontSize: 14 }}>
            <li>Explicit DENY from any assigned role takes precedence.</li>
            <li>Otherwise, an applicable ALLOW grants access.</li>
            <li>No matching ALLOW results in a default DENY.</li>
          </ol>
        </section>
      </div>
    </main>
  );
}
