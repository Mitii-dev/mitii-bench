import React, { useMemo, useState } from "react";

const FEATURES = [
  {
    id: "workspace-core",
    name: "Workspace Core",
    dependencies: [],
  },
  {
    id: "user-directory",
    name: "User Directory",
    dependencies: ["workspace-core"],
  },
  {
    id: "audit-trail",
    name: "Audit Trail",
    dependencies: ["workspace-core"],
  },
  {
    id: "reporting",
    name: "Reporting",
    dependencies: ["user-directory", "audit-trail"],
  },
  {
    id: "scheduled-export",
    name: "Scheduled Export",
    dependencies: ["reporting"],
  },
  {
    id: "team-workspaces",
    name: "Team Workspaces",
    dependencies: ["user-directory"],
  },
  {
    id: "billing-center",
    name: "Billing Center",
    dependencies: ["team-workspaces", "audit-trail"],
  },
  {
    id: "workflow-engine",
    name: "Workflow Engine",
    dependencies: ["automation"],
  },
  {
    id: "automation",
    name: "Automation",
    dependencies: ["workflow-engine"],
  },
];

const FEATURE_MAP = Object.fromEntries(
  FEATURES.map((feature) => [feature.id, feature]),
);

const INITIAL_ENABLED = {
  "workspace-core": true,
  "user-directory": false,
  "audit-trail": false,
  reporting: false,
  "scheduled-export": false,
  "team-workspaces": false,
  "billing-center": false,
  "workflow-engine": false,
  automation: false,
};

function getCycleContaining(featureId) {
  function visit(currentId, path) {
    const cycleStart = path.indexOf(currentId);

    if (cycleStart !== -1) {
      return path.slice(cycleStart).concat(currentId);
    }

    const feature = FEATURE_MAP[currentId];
    if (!feature) return null;

    const nextPath = [...path, currentId];

    for (const dependencyId of feature.dependencies) {
      const cycle = visit(dependencyId, nextPath);

      if (cycle) return cycle;
    }

    return null;
  }

  const cycle = visit(featureId, []);

  return cycle?.includes(featureId) ? cycle : null;
}

function getEnabledDependents(featureId, enabled) {
  return FEATURES.filter(
    (feature) =>
      enabled[feature.id] && feature.dependencies.includes(featureId),
  );
}

function getBlockReason(featureId, enabled, visited = new Set()) {
  const feature = FEATURE_MAP[featureId];

  if (!feature) {
    return "Unknown feature.";
  }

  const cycle = getCycleContaining(featureId);

  if (cycle) {
    return `Circular dependency detected: ${cycle
      .map((id) => FEATURE_MAP[id].name)
      .join(" → ")}.`;
  }

  if (visited.has(featureId)) {
    return "A dependency cycle prevents this feature from being resolved.";
  }

  const nextVisited = new Set(visited);
  nextVisited.add(featureId);

  for (const dependencyId of feature.dependencies) {
    if (getCycleContaining(dependencyId)) {
      const dependency = FEATURE_MAP[dependencyId];
      const dependencyCycle = getCycleContaining(dependencyId);

      return `${dependency.name} cannot be enabled because it participates in a circular dependency: ${dependencyCycle
        .map((id) => FEATURE_MAP[id].name)
        .join(" → ")}.`;
    }

    if (!enabled[dependencyId]) {
      const dependency = FEATURE_MAP[dependencyId];
      const nestedReason = getBlockReason(dependencyId, enabled, nextVisited);

      if (nestedReason) {
        return `${feature.name} requires ${dependency.name}. ${nestedReason}`;
      }

      return `${feature.name} requires ${dependency.name} to be enabled.`;
    }
  }

  return "";
}

function getFeatureStatus(feature, enabled) {
  if (enabled[feature.id]) {
    return "Enabled";
  }

  if (getCycleContaining(feature.id)) {
    return "Cycle detected";
  }

  if (getBlockReason(feature.id, enabled)) {
    return "Blocked";
  }

  return "Disabled";
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f4f6fa",
    color: "#172033",
    padding: "32px 20px",
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif",
  },
  container: {
    maxWidth: 1120,
    margin: "0 auto",
  },
  header: {
    marginBottom: 24,
  },
  eyebrow: {
    color: "#64748b",
    fontSize: 12,
    fontWeight: 700,
    letterSpacing: "0.12em",
    textTransform: "uppercase",
    marginBottom: 8,
  },
  title: {
    margin: "0 0 8px",
    fontSize: 30,
    lineHeight: 1.2,
  },
  subtitle: {
    margin: 0,
    color: "#64748b",
    lineHeight: 1.6,
  },
  summary: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
    gap: 12,
    marginBottom: 20,
  },
  summaryCard: {
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: 12,
    padding: 16,
  },
  summaryLabel: {
    color: "#64748b",
    fontSize: 12,
    marginBottom: 8,
  },
  summaryValue: {
    fontSize: 25,
    fontWeight: 800,
  },
  panel: {
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: 14,
    padding: 20,
    marginBottom: 18,
    boxShadow: "0 4px 18px rgba(15, 23, 42, 0.04)",
  },
  sectionTitle: {
    fontSize: 17,
    margin: "0 0 14px",
  },
  list: {
    display: "grid",
    gap: 12,
  },
  card: {
    border: "1px solid #e2e8f0",
    borderRadius: 11,
    padding: 16,
    background: "#ffffff",
  },
  cardHeader: {
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  featureName: {
    margin: 0,
    fontSize: 15,
    fontWeight: 750,
  },
  featureId: {
    display: "block",
    marginTop: 4,
    fontSize: 11,
    color: "#94a3b8",
  },
  status: {
    display: "inline-flex",
    borderRadius: 999,
    padding: "5px 9px",
    fontSize: 11,
    fontWeight: 800,
    background: "#f1f5f9",
    color: "#475569",
  },
  enabled: {
    background: "#dcfce7",
    color: "#166534",
  },
  blocked: {
    background: "#fee2e2",
    color: "#991b1b",
  },
  cycle: {
    background: "#fef3c7",
    color: "#92400e",
  },
  dependencies: {
    color: "#64748b",
    fontSize: 12,
    margin: "12px 0 0",
    lineHeight: 1.6,
  },
  reason: {
    color: "#991b1b",
    fontSize: 12,
    lineHeight: 1.6,
    margin: "10px 0 0",
    padding: 10,
    borderRadius: 8,
    background: "#fff1f2",
  },
  cycleReason: {
    color: "#92400e",
    background: "#fffbeb",
  },
  button: {
    border: "1px solid #cbd5e1",
    borderRadius: 8,
    padding: "9px 13px",
    fontSize: 12,
    fontWeight: 750,
    cursor: "pointer",
    background: "#ffffff",
    color: "#334155",
  },
  enableButton: {
    background: "#172033",
    border: "1px solid #172033",
    color: "#ffffff",
  },
  graph: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
    gap: 10,
  },
  graphNode: {
    border: "1px solid #e2e8f0",
    borderRadius: 9,
    padding: 12,
    background: "#f8fafc",
  },
  graphName: {
    fontSize: 13,
    fontWeight: 750,
  },
  graphDependencies: {
    fontSize: 11,
    color: "#64748b",
    lineHeight: 1.5,
    marginTop: 5,
  },
  statusMessage: {
    minHeight: 22,
    margin: "12px 0 0",
    color: "#475569",
    fontSize: 13,
  },
};

function StatusBadge({ status }) {
  let badgeStyle = styles.status;

  if (status === "Enabled") {
    badgeStyle = { ...styles.status, ...styles.enabled };
  } else if (status === "Blocked") {
    badgeStyle = { ...styles.status, ...styles.blocked };
  } else if (status === "Cycle detected") {
    badgeStyle = { ...styles.status, ...styles.cycle };
  }

  return <span style={badgeStyle}>{status}</span>;
}

export function App() {
  const [enabled, setEnabled] = useState(INITIAL_ENABLED);
  const [message, setMessage] = useState(
    "Workspace Core is enabled. Enable its dependent features to unlock more functionality.",
  );

  const counts = useMemo(() => {
    const enabledCount = FEATURES.filter(
      (feature) => enabled[feature.id],
    ).length;

    const cycleCount = FEATURES.filter((feature) =>
      getCycleContaining(feature.id),
    ).length;

    const blockedCount = FEATURES.filter(
      (feature) =>
        !enabled[feature.id] &&
        !getCycleContaining(feature.id) &&
        Boolean(getBlockReason(feature.id, enabled)),
    ).length;

    return {
      enabled: enabledCount,
      blocked: blockedCount,
      cycles: cycleCount,
    };
  }, [enabled]);

  function enableFeature(featureId) {
    const feature = FEATURE_MAP[featureId];
    const reason = getBlockReason(featureId, enabled);

    if (reason) {
      setMessage(`Cannot enable ${feature.name}. ${reason}`);
      return;
    }

    setEnabled((current) => ({
      ...current,
      [featureId]: true,
    }));

    setMessage(`${feature.name} has been enabled.`);
  }

  function disableFeature(featureId) {
    const feature = FEATURE_MAP[featureId];

    const dependents = getEnabledDependents(featureId, enabled);

    if (dependents.length > 0) {
      const dependentNames = dependents
        .map((dependent) => dependent.name)
        .join(", ");

      setMessage(
        `Cannot disable ${feature.name}. It is required by enabled feature(s): ${dependentNames}.`,
      );
      return;
    }

    setEnabled((current) => ({
      ...current,
      [featureId]: false,
    }));

    setMessage(`${feature.name} has been disabled.`);
  }

  function toggleFeature(featureId) {
    if (enabled[featureId]) {
      disableFeature(featureId);
    } else {
      enableFeature(featureId);
    }
  }

  return (
    <main style={styles.page}>
      <div style={styles.container}>
        <header style={styles.header}>
          <div style={styles.eyebrow}>Workspace administration</div>
          <h1 style={styles.title}>Feature Dependency Resolver</h1>
          <p style={styles.subtitle}>
            Manage workspace capabilities while respecting dependency
            requirements and circular dependency constraints.
          </p>
        </header>

        <section style={styles.summary} aria-label="Feature summary">
          <div style={styles.summaryCard}>
            <div style={styles.summaryLabel}>Total features</div>
            <div style={styles.summaryValue}>{FEATURES.length}</div>
          </div>
          <div style={styles.summaryCard}>
            <div style={styles.summaryLabel}>Enabled</div>
            <div style={styles.summaryValue}>{counts.enabled}</div>
          </div>
          <div style={styles.summaryCard}>
            <div style={styles.summaryLabel}>Blocked</div>
            <div style={styles.summaryValue}>{counts.blocked}</div>
          </div>
          <div style={styles.summaryCard}>
            <div style={styles.summaryLabel}>Cyclic features</div>
            <div style={styles.summaryValue}>{counts.cycles}</div>
          </div>
        </section>

        <section style={styles.panel}>
          <h2 style={styles.sectionTitle}>Feature dependency graph</h2>

          <div data-testid="dependency-graph" style={styles.graph}>
            {FEATURES.map((feature) => (
              <div
                key={feature.id}
                style={styles.graphNode}
                data-testid={`graph-node-${feature.id}`}
              >
                <div style={styles.graphName}>{feature.name}</div>
                <div style={styles.graphDependencies}>
                  Depends on:{" "}
                  {feature.dependencies.length
                    ? feature.dependencies
                        .map((id) => FEATURE_MAP[id].name)
                        .join(", ")
                    : "None"}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section style={styles.panel}>
          <h2 style={styles.sectionTitle}>Workspace features</h2>

          <div data-testid="feature-list" style={styles.list}>
            {FEATURES.map((feature) => {
              const isEnabled = Boolean(enabled[feature.id]);
              const status = getFeatureStatus(feature, enabled);
              const reason = isEnabled
                ? ""
                : getBlockReason(feature.id, enabled);
              const cycle = getCycleContaining(feature.id);

              const dependencyNames = feature.dependencies.length
                ? feature.dependencies
                    .map((id) => FEATURE_MAP[id].name)
                    .join(", ")
                : "None";

              return (
                <article
                  key={feature.id}
                  data-testid={`feature-card-${feature.id}`}
                  style={styles.card}
                >
                  <div style={styles.cardHeader}>
                    <div>
                      <h3 style={styles.featureName}>{feature.name}</h3>
                      <span style={styles.featureId}>{feature.id}</span>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: 10,
                      }}
                    >
                      <span data-testid={`feature-status-${feature.id}`}>
                        <StatusBadge status={status} />
                      </span>

                      <button
                        type="button"
                        data-testid={`feature-toggle-${feature.id}`}
                        aria-label={`${isEnabled ? "Disable" : "Enable"} ${feature.name}`}
                        style={{
                          ...styles.button,
                          ...(isEnabled ? {} : styles.enableButton),
                        }}
                        onClick={() => toggleFeature(feature.id)}
                      >
                        {isEnabled ? "Disable" : "Enable"}
                      </button>
                    </div>
                  </div>

                  <p
                    data-testid={`feature-dependencies-${feature.id}`}
                    style={styles.dependencies}
                  >
                    <strong>Dependencies:</strong> {dependencyNames}
                  </p>

                  {cycle && (
                    <p
                      data-testid={`feature-cycle-${feature.id}`}
                      style={{
                        ...styles.reason,
                        ...styles.cycleReason,
                      }}
                    >
                      Circular dependency:{" "}
                      {cycle.map((id) => FEATURE_MAP[id].name).join(" → ")}
                    </p>
                  )}

                  {reason && (
                    <p
                      data-testid={`feature-reason-${feature.id}`}
                      style={styles.reason}
                    >
                      {reason}
                    </p>
                  )}
                </article>
              );
            })}
          </div>

          <p
            data-testid="feature-status-message"
            role="status"
            aria-live="polite"
            style={styles.statusMessage}
          >
            {message}
          </p>
        </section>
      </div>
    </main>
  );
}
