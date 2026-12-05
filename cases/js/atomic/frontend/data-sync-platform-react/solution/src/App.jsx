import { useMemo, useState } from "react";

const TENANTS = [
  { id: "acme", name: "Acme Corporation" },
  { id: "globex", name: "Globex Industries" },
];

const INITIAL_CONNECTORS = {
  acme: [
    {
      id: "crm",
      name: "CRM",
      status: "Connected",
      endpoint: "https://acme.example.com/crm",
      enabled: true,
    },
    {
      id: "warehouse",
      name: "Data Warehouse",
      status: "Connected",
      endpoint: "https://acme.example.com/warehouse",
      enabled: true,
    },
  ],
  globex: [
    {
      id: "crm",
      name: "CRM",
      status: "Connected",
      endpoint: "https://globex.example.com/crm",
      enabled: true,
    },
    {
      id: "warehouse",
      name: "Data Warehouse",
      status: "Disconnected",
      endpoint: "https://globex.example.com/warehouse",
      enabled: false,
    },
  ],
};

const INITIAL_MAPPINGS = {
  acme: [
    { id: "customer_id", source: "customer_id", target: "customerId" },
    { id: "email", source: "email_address", target: "email" },
    { id: "updated_at", source: "updated_at", target: "updatedAt" },
  ],
  globex: [
    { id: "customer_id", source: "customer_id", target: "id" },
    { id: "email", source: "email_address", target: "email" },
    { id: "updated_at", source: "modified_on", target: "updatedAt" },
  ],
};

const INITIAL_DRIFT = {
  acme: [
    {
      id: "DRIFT-01",
      connector: "CRM",
      field: "phone_number",
      type: "New source field",
      status: "Open",
    },
    {
      id: "DRIFT-02",
      connector: "Data Warehouse",
      field: "updated_at",
      type: "Type changed: timestamp → string",
      status: "Open",
    },
  ],
  globex: [
    {
      id: "DRIFT-03",
      connector: "CRM",
      field: "customer_status",
      type: "New source field",
      status: "Open",
    },
  ],
};

const INITIAL_RULES = {
  acme: [
    { field: "email", source: "CRM" },
    { field: "customer_status", source: "CRM" },
    { field: "updated_at", source: "Data Warehouse" },
  ],
  globex: [
    { field: "email", source: "CRM" },
    { field: "customer_status", source: "Data Warehouse" },
    { field: "updated_at", source: "CRM" },
  ],
};

const INITIAL_RUNS = {
  acme: [
    {
      id: "RUN-101",
      mode: "Scheduled",
      status: "Completed",
      timestamp: "2026-11-30T09:00:00.000Z",
      processed: 120,
      created: 8,
      updated: 17,
      failed: 2,
      previousCheckpoint: "cursor-100",
      checkpoint: "cursor-101",
      rolledBack: false,
    },
    {
      id: "RUN-100",
      mode: "Manual",
      status: "Completed",
      timestamp: "2026-11-29T09:00:00.000Z",
      processed: 105,
      created: 5,
      updated: 14,
      failed: 1,
      previousCheckpoint: "cursor-099",
      checkpoint: "cursor-100",
      rolledBack: false,
    },
  ],
  globex: [
    {
      id: "RUN-201",
      mode: "Scheduled",
      status: "Completed",
      timestamp: "2026-11-30T10:00:00.000Z",
      processed: 80,
      created: 4,
      updated: 12,
      failed: 0,
      previousCheckpoint: "globex-200",
      checkpoint: "globex-201",
      rolledBack: false,
    },
    {
      id: "RUN-200",
      mode: "Manual",
      status: "Completed",
      timestamp: "2026-11-29T10:00:00.000Z",
      processed: 72,
      created: 3,
      updated: 9,
      failed: 1,
      previousCheckpoint: "globex-199",
      checkpoint: "globex-200",
      rolledBack: false,
    },
  ],
};

const INITIAL_JOBS = {
  acme: [
    { id: "JOB-01", name: "Customer sync", status: "Failed", attempts: 2 },
    { id: "JOB-02", name: "Order sync", status: "Queued", attempts: 0 },
  ],
  globex: [
    { id: "JOB-03", name: "Inventory sync", status: "Failed", attempts: 1 },
  ],
};

const INITIAL_DEAD_LETTERS = {
  acme: [
    {
      id: "DLQ-01",
      record: "customer-884",
      reason: "Invalid email format",
      status: "Pending",
      attempts: 0,
    },
    {
      id: "DLQ-02",
      record: "customer-912",
      reason: "Missing required customer ID",
      status: "Pending",
      attempts: 1,
    },
  ],
  globex: [
    {
      id: "DLQ-03",
      record: "inventory-104",
      reason: "Unknown warehouse reference",
      status: "Pending",
      attempts: 0,
    },
  ],
};

const INITIAL_CHECKPOINTS = {
  acme: "cursor-101",
  globex: "globex-201",
};

const INITIAL_SCHEDULES = {
  acme: { enabled: true, interval: "Every 15 minutes" },
  globex: { enabled: false, interval: "Every hour" },
};

const TARGET_FIELDS = [
  "customerId",
  "id",
  "email",
  "updatedAt",
  "phone",
  "status",
];

const panelStyle = {
  background: "#fff",
  border: "1px solid #e2e8f0",
  borderRadius: 12,
  padding: 18,
  marginBottom: 16,
};

const inputStyle = {
  border: "1px solid #cbd5e1",
  borderRadius: 7,
  padding: "9px 10px",
  width: "100%",
  boxSizing: "border-box",
  background: "#fff",
  color: "#172033",
};

const buttonStyle = {
  border: "1px solid #cbd5e1",
  borderRadius: 7,
  padding: "8px 12px",
  background: "#fff",
  color: "#172033",
  cursor: "pointer",
  fontWeight: 600,
};

const primaryButtonStyle = {
  ...buttonStyle,
  background: "#2454a6",
  borderColor: "#2454a6",
  color: "#fff",
};

const mutedStyle = { color: "#64748b", fontSize: 13 };

function createTenantState(initial) {
  return Object.fromEntries(
    Object.entries(initial).map(([tenantId, value]) => [
      tenantId,
      structuredClone(value),
    ]),
  );
}

function formatDate(value) {
  return new Date(value).toLocaleString();
}

function Stat({ label, value }) {
  return (
    <div
      style={{
        background: "#fff",
        border: "1px solid #e2e8f0",
        borderRadius: 9,
        padding: 14,
      }}
    >
      <div style={mutedStyle}>{label}</div>
      <strong style={{ fontSize: 23 }}>{value}</strong>
    </div>
  );
}

function SectionTitle({ children, detail }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <h2 style={{ fontSize: 17, margin: 0 }}>{children}</h2>
      {detail && <p style={{ ...mutedStyle, marginBottom: 0 }}>{detail}</p>}
    </div>
  );
}

export function App() {
  const [tenant, setTenant] = useState("acme");
  const [connectors, setConnectors] = useState(() =>
    createTenantState(INITIAL_CONNECTORS),
  );
  const [mappings, setMappings] = useState(() =>
    createTenantState(INITIAL_MAPPINGS),
  );
  const [drifts, setDrifts] = useState(() => createTenantState(INITIAL_DRIFT));
  const [rules, setRules] = useState(() => createTenantState(INITIAL_RULES));
  const [runs, setRuns] = useState(() => createTenantState(INITIAL_RUNS));
  const [jobs, setJobs] = useState(() => createTenantState(INITIAL_JOBS));
  const [deadLetters, setDeadLetters] = useState(() =>
    createTenantState(INITIAL_DEAD_LETTERS),
  );
  const [checkpoints, setCheckpoints] = useState(INITIAL_CHECKPOINTS);
  const [schedules, setSchedules] = useState(INITIAL_SCHEDULES);
  const [endpointDrafts, setEndpointDrafts] = useState({});
  const [mappingDrafts, setMappingDrafts] = useState({});
  const [ruleDrafts, setRuleDrafts] = useState({});
  const [backfillStart, setBackfillStart] = useState("2026-11-01");
  const [backfillEnd, setBackfillEnd] = useState("2026-11-30");
  const [compareA, setCompareA] = useState(INITIAL_RUNS.acme[0].id);
  const [compareB, setCompareB] = useState(INITIAL_RUNS.acme[1].id);
  const [nextRunNumber, setNextRunNumber] = useState(300);
  const [message, setMessage] = useState("");

  const tenantName = TENANTS.find((item) => item.id === tenant)?.name ?? tenant;

  const tenantConnectors = connectors[tenant] ?? [];
  const tenantMappings = mappings[tenant] ?? [];
  const tenantDrifts = drifts[tenant] ?? [];
  const tenantRules = rules[tenant] ?? [];
  const tenantRuns = runs[tenant] ?? [];
  const tenantJobs = jobs[tenant] ?? [];
  const tenantDeadLetters = deadLetters[tenant] ?? [];
  const tenantSchedule = schedules[tenant] ?? {
    enabled: false,
    interval: "Every hour",
  };

  const comparison = useMemo(() => {
    const first = tenantRuns.find((run) => run.id === compareA);
    const second = tenantRuns.find((run) => run.id === compareB);

    if (!first || !second || first.id === second.id) return null;

    return {
      first,
      second,
      differences: {
        processed: first.processed - second.processed,
        created: first.created - second.created,
        updated: first.updated - second.updated,
        failed: first.failed - second.failed,
      },
    };
  }, [tenantRuns, compareA, compareB]);

  function setTenantState(setter, updater) {
    setter((current) => ({
      ...current,
      [tenant]: updater(current[tenant] ?? []),
    }));
  }

  function updateConnector(connectorId, patch) {
    setTenantState(setConnectors, (current) =>
      current.map((connector) =>
        connector.id === connectorId ? { ...connector, ...patch } : connector,
      ),
    );
  }

  function saveConnector(connectorId) {
    const connector = tenantConnectors.find((item) => item.id === connectorId);
    const endpoint =
      endpointDrafts[`${tenant}:${connectorId}`] ?? connector?.endpoint ?? "";

    try {
      const parsed = new URL(endpoint);
      if (!["http:", "https:"].includes(parsed.protocol)) {
        throw new Error("Invalid protocol");
      }
    } catch {
      setMessage("Enter a valid HTTP or HTTPS connector endpoint.");
      return;
    }

    updateConnector(connectorId, { endpoint, status: "Connected" });
    setMessage(`${connector?.name ?? "Connector"} configuration saved.`);
  }

  function saveMapping(mappingId) {
    const mapping = tenantMappings.find((item) => item.id === mappingId);
    const target =
      mappingDrafts[`${tenant}:${mappingId}`] ?? mapping?.target ?? "";

    if (!target.trim()) {
      setMessage("Select a target field before saving the mapping.");
      return;
    }

    setTenantState(setMappings, (current) =>
      current.map((item) =>
        item.id === mappingId ? { ...item, target } : item,
      ),
    );
    setMessage(`Mapping for ${mapping?.source} saved.`);
  }

  function resolveDrift(driftId) {
    setTenantState(setDrifts, (current) =>
      current.map((item) =>
        item.id === driftId ? { ...item, status: "Resolved" } : item,
      ),
    );
    setMessage(`${driftId} marked as resolved.`);
  }

  function saveSourceRule(field) {
    const source =
      ruleDrafts[`${tenant}:${field}`] ??
      tenantRules.find((rule) => rule.field === field)?.source;

    if (!source) {
      setMessage("Choose a source-of-truth system.");
      return;
    }

    setTenantState(setRules, (current) =>
      current.map((rule) =>
        rule.field === field ? { ...rule, source } : rule,
      ),
    );
    setMessage(`Source-of-truth rule for ${field} saved.`);
  }

  function updateSchedule(patch) {
    setSchedules((current) => ({
      ...current,
      [tenant]: { ...current[tenant], ...patch },
    }));
    setMessage("Schedule configuration updated.");
  }

  function appendRun(mode, range = null) {
    const disabledConnector = tenantConnectors.find(
      (connector) => !connector.enabled,
    );

    if (disabledConnector) {
      setMessage(
        `${disabledConnector.name} is disabled. Enable all connectors before running synchronization.`,
      );
      return;
    }

    const id = `RUN-${nextRunNumber}`;
    const previousCheckpoint = checkpoints[tenant];
    const checkpoint = `${tenant}-cursor-${nextRunNumber}`;

    const run = {
      id,
      mode,
      status: "Completed",
      timestamp: new Date().toISOString(),
      processed: mode === "Backfill" ? 64 : 120,
      created: mode === "Backfill" ? 6 : 8,
      updated: mode === "Backfill" ? 11 : 17,
      failed: mode === "Backfill" ? 1 : 2,
      previousCheckpoint,
      checkpoint,
      rolledBack: false,
      range,
    };

    setRuns((current) => ({
      ...current,
      [tenant]: [run, ...(current[tenant] ?? [])],
    }));
    setCheckpoints((current) => ({
      ...current,
      [tenant]: checkpoint,
    }));
    setNextRunNumber((current) => current + 1);
    setCompareA(id);
    setCompareB(tenantRuns[0]?.id ?? "");
    setMessage(`${mode} synchronization completed as ${id}.`);
  }

  function retryJob(jobId) {
    setTenantState(setJobs, (current) =>
      current.map((job) =>
        job.id === jobId
          ? {
              ...job,
              status: "Completed",
              attempts: job.attempts + 1,
            }
          : job,
      ),
    );
    setMessage(`${jobId} retry completed.`);
  }

  function retryDeadLetter(entryId) {
    setTenantState(setDeadLetters, (current) =>
      current.map((entry) =>
        entry.id === entryId
          ? {
              ...entry,
              status: "Retried",
              attempts: entry.attempts + 1,
            }
          : entry,
      ),
    );
    setMessage(`${entryId} retried.`);
  }

  function dismissDeadLetter(entryId) {
    setTenantState(setDeadLetters, (current) =>
      current.map((entry) =>
        entry.id === entryId ? { ...entry, status: "Dismissed" } : entry,
      ),
    );
    setMessage(`${entryId} dismissed.`);
  }

  function startBackfill() {
    if (!backfillStart || !backfillEnd) {
      setMessage("Select both a backfill start date and end date.");
      return;
    }

    if (backfillStart > backfillEnd) {
      setMessage("Backfill start date must not be after the end date.");
      return;
    }

    appendRun("Backfill", {
      start: backfillStart,
      end: backfillEnd,
    });
  }

  function rollbackLatestRun() {
    const eligibleRun = tenantRuns.find(
      (run) =>
        run.status === "Completed" &&
        !run.rolledBack &&
        run.mode !== "Rollback",
    );

    if (!eligibleRun) {
      setMessage("There is no eligible synchronization run to roll back.");
      return;
    }

    setRuns((current) => ({
      ...current,
      [tenant]: [
        {
          id: `ROLLBACK-${eligibleRun.id}`,
          mode: "Rollback",
          status: "Completed",
          timestamp: new Date().toISOString(),
          processed: 0,
          created: 0,
          updated: 0,
          failed: 0,
          previousCheckpoint: checkpoints[tenant],
          checkpoint: eligibleRun.previousCheckpoint,
          rolledBack: false,
          rolledBackRun: eligibleRun.id,
        },
        (current[tenant] ?? []).map((run) =>
          run.id === eligibleRun.id ? { ...run, rolledBack: true } : run,
        ),
      ].flat(),
    }));

    setCheckpoints((current) => ({
      ...current,
      [tenant]: eligibleRun.previousCheckpoint,
    }));
    setMessage(`${eligibleRun.id} rolled back successfully.`);
  }

  function changeTenant(nextTenant) {
    setTenant(nextTenant);
    const nextRuns = runs[nextTenant] ?? [];
    setCompareA(nextRuns[0]?.id ?? "");
    setCompareB(nextRuns[1]?.id ?? "");
    setMessage("");
  }

  return (
    <main
      data-testid="data-sync-platform"
      style={{
        minHeight: "100vh",
        background: "#f3f6fb",
        color: "#172033",
        padding: 24,
        fontFamily: "Inter, Arial, sans-serif",
      }}
    >
      <div style={{ maxWidth: 1280, margin: "0 auto" }}>
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 16,
            marginBottom: 20,
          }}
        >
          <div>
            <div style={{ ...mutedStyle, marginBottom: 5 }}>
              DATA OPERATIONS / INTEGRATION CONTROL
            </div>
            <h1 style={{ margin: 0, fontSize: 28 }}>Data Sync Platform</h1>
            <p style={mutedStyle}>
              Configure connectors, operate sync jobs, and monitor data quality.
            </p>
          </div>

          <div style={{ minWidth: 230 }}>
            <label
              htmlFor="tenant-selector"
              style={{ display: "block", fontSize: 12, marginBottom: 5 }}
            >
              Active tenant
            </label>
            <select
              id="tenant-selector"
              data-testid="tenant-selector"
              value={tenant}
              onChange={(event) => changeTenant(event.target.value)}
              style={inputStyle}
            >
              {TENANTS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>
        </header>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
            gap: 12,
            marginBottom: 16,
          }}
        >
          <Stat label="Connectors" value={tenantConnectors.length} />
          <Stat
            label="Open schema drift"
            value={tenantDrifts.filter((item) => item.status === "Open").length}
          />
          <Stat
            label="Failed jobs"
            value={tenantJobs.filter((job) => job.status === "Failed").length}
          />
          <Stat
            label="Pending dead letters"
            value={
              tenantDeadLetters.filter((entry) => entry.status === "Pending")
                .length
            }
          />
        </div>

        <section style={panelStyle}>
          <SectionTitle detail={`Connection settings for ${tenantName}`}>
            Connector configuration
          </SectionTitle>
          <div
            data-testid="connector-list"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: 12,
            }}
          >
            {tenantConnectors.map((connector) => (
              <article
                key={connector.id}
                data-testid="connector-card"
                style={{
                  border: "1px solid #e2e8f0",
                  borderRadius: 9,
                  padding: 14,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 8,
                  }}
                >
                  <strong>{connector.name}</strong>
                  <span style={mutedStyle}>{connector.status}</span>
                </div>

                <label
                  htmlFor={`endpoint-${connector.id}`}
                  style={{
                    display: "block",
                    fontSize: 12,
                    margin: "12px 0 5px",
                  }}
                >
                  Connector endpoint
                </label>
                <input
                  id={`endpoint-${connector.id}`}
                  data-testid="connector-endpoint"
                  aria-label={`${connector.name} endpoint`}
                  value={
                    endpointDrafts[`${tenant}:${connector.id}`] ??
                    connector.endpoint
                  }
                  onChange={(event) =>
                    setEndpointDrafts((current) => ({
                      ...current,
                      [`${tenant}:${connector.id}`]: event.target.value,
                    }))
                  }
                  style={inputStyle}
                />

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 10,
                    marginTop: 12,
                  }}
                >
                  <label style={{ fontSize: 13 }}>
                    <input
                      type="checkbox"
                      data-testid="connector-enabled"
                      aria-label={`Enable ${connector.name}`}
                      checked={connector.enabled}
                      onChange={(event) =>
                        updateConnector(connector.id, {
                          enabled: event.target.checked,
                          status: event.target.checked
                            ? "Connected"
                            : "Disabled",
                        })
                      }
                    />{" "}
                    Enabled
                  </label>
                  <button
                    type="button"
                    data-testid="save-connector"
                    style={buttonStyle}
                    onClick={() => saveConnector(connector.id)}
                  >
                    Save connector
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section style={panelStyle}>
          <SectionTitle detail="Map incoming source fields to normalized target fields.">
            Field mapping
          </SectionTitle>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ textAlign: "left", background: "#f8fafc" }}>
                  <th style={{ padding: 10 }}>Source field</th>
                  <th style={{ padding: 10 }}>Target field</th>
                  <th style={{ padding: 10 }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {tenantMappings.map((mapping) => (
                  <tr key={mapping.id}>
                    <td style={{ padding: 10, borderTop: "1px solid #e2e8f0" }}>
                      {mapping.source}
                    </td>
                    <td style={{ padding: 10, borderTop: "1px solid #e2e8f0" }}>
                      <select
                        data-testid="field-mapping"
                        aria-label={`Target field for ${mapping.id}`}
                        value={
                          mappingDrafts[`${tenant}:${mapping.id}`] ??
                          mapping.target
                        }
                        onChange={(event) =>
                          setMappingDrafts((current) => ({
                            ...current,
                            [`${tenant}:${mapping.id}`]: event.target.value,
                          }))
                        }
                        style={inputStyle}
                      >
                        <option value="">Select target field</option>
                        {TARGET_FIELDS.map((field) => (
                          <option key={field} value={field}>
                            {field}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td style={{ padding: 10, borderTop: "1px solid #e2e8f0" }}>
                      <button
                        type="button"
                        data-testid="save-mapping"
                        style={buttonStyle}
                        onClick={() => saveMapping(mapping.id)}
                      >
                        Save mapping
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section style={panelStyle} data-testid="schema-drift">
          <SectionTitle detail="Review source schema changes before they affect synchronization.">
            Schema drift
          </SectionTitle>
          {tenantDrifts.length === 0 ? (
            <p style={mutedStyle}>No schema drift detected.</p>
          ) : (
            tenantDrifts.map((drift) => (
              <div
                key={drift.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 12,
                  borderTop: "1px solid #e2e8f0",
                  padding: "12px 0",
                }}
              >
                <div>
                  <strong>{drift.field}</strong>
                  <div style={mutedStyle}>
                    {drift.id} · {drift.connector} · {drift.type}
                  </div>
                </div>
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <span style={mutedStyle}>{drift.status}</span>
                  {drift.status === "Open" && (
                    <button
                      type="button"
                      data-testid="resolve-drift"
                      style={buttonStyle}
                      onClick={() => resolveDrift(drift.id)}
                    >
                      Resolve
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </section>

        <section style={panelStyle}>
          <SectionTitle detail="Choose the authoritative system for each normalized field.">
            Source-of-truth rules
          </SectionTitle>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
              gap: 12,
            }}
          >
            {tenantRules.map((rule) => (
              <div
                key={rule.field}
                style={{
                  border: "1px solid #e2e8f0",
                  borderRadius: 8,
                  padding: 12,
                }}
              >
                <label
                  htmlFor={`source-${rule.field}`}
                  style={{
                    display: "block",
                    fontWeight: 600,
                    fontSize: 13,
                    marginBottom: 7,
                  }}
                >
                  {rule.field}
                </label>
                <select
                  id={`source-${rule.field}`}
                  data-testid="source-of-truth"
                  aria-label={`Source of truth for ${rule.field}`}
                  value={ruleDrafts[`${tenant}:${rule.field}`] ?? rule.source}
                  onChange={(event) =>
                    setRuleDrafts((current) => ({
                      ...current,
                      [`${tenant}:${rule.field}`]: event.target.value,
                    }))
                  }
                  style={inputStyle}
                >
                  <option value="CRM">CRM</option>
                  <option value="Data Warehouse">Data Warehouse</option>
                </select>
                <button
                  type="button"
                  data-testid="save-source-rule"
                  style={{ ...buttonStyle, marginTop: 8 }}
                  onClick={() => saveSourceRule(rule.field)}
                >
                  Save rule
                </button>
              </div>
            ))}
          </div>
        </section>

        <section style={panelStyle}>
          <SectionTitle detail="Control automatic synchronization and launch manual runs.">
            Job scheduling and execution
          </SectionTitle>
          <div
            style={{
              display: "flex",
              alignItems: "end",
              flexWrap: "wrap",
              gap: 16,
            }}
          >
            <label style={{ fontSize: 13 }}>
              <input
                type="checkbox"
                data-testid="schedule-enabled"
                checked={tenantSchedule.enabled}
                onChange={(event) =>
                  updateSchedule({ enabled: event.target.checked })
                }
              />{" "}
              Scheduled sync enabled
            </label>
            <div style={{ minWidth: 200 }}>
              <label
                htmlFor="schedule-interval"
                style={{
                  display: "block",
                  fontSize: 12,
                  marginBottom: 5,
                }}
              >
                Schedule interval
              </label>
              <select
                id="schedule-interval"
                data-testid="schedule-interval"
                value={tenantSchedule.interval}
                onChange={(event) =>
                  updateSchedule({ interval: event.target.value })
                }
                style={inputStyle}
              >
                <option>Every 5 minutes</option>
                <option>Every 15 minutes</option>
                <option>Every 30 minutes</option>
                <option>Every hour</option>
                <option>Every day</option>
              </select>
            </div>
            <button
              type="button"
              data-testid="run-sync"
              style={primaryButtonStyle}
              onClick={() => appendRun("Manual")}
            >
              Run synchronization
            </button>
          </div>
        </section>

        <section style={panelStyle} data-testid="job-list">
          <SectionTitle detail="Retry failed synchronization jobs.">
            Job queue
          </SectionTitle>
          {tenantJobs.map((job) => (
            <div
              key={job.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                flexWrap: "wrap",
                borderTop: "1px solid #e2e8f0",
                padding: "12px 0",
              }}
            >
              <div>
                <strong>{job.name}</strong>
                <div style={mutedStyle}>
                  {job.id} · {job.status} · {job.attempts} attempts
                </div>
              </div>
              {job.status === "Failed" && (
                <button
                  type="button"
                  data-testid="retry-job"
                  style={buttonStyle}
                  onClick={() => retryJob(job.id)}
                >
                  Retry job
                </button>
              )}
            </div>
          ))}
        </section>

        <section style={panelStyle} data-testid="dead-letter-list">
          <SectionTitle detail="Inspect records that could not be synchronized.">
            Dead-letter queue
          </SectionTitle>
          {tenantDeadLetters.length === 0 ? (
            <p style={mutedStyle}>No dead-letter records.</p>
          ) : (
            tenantDeadLetters.map((entry) => (
              <div
                key={entry.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 12,
                  borderTop: "1px solid #e2e8f0",
                  padding: "12px 0",
                }}
              >
                <div>
                  <strong>{entry.record}</strong>
                  <div style={mutedStyle}>
                    {entry.id} · {entry.reason}
                  </div>
                  <div style={mutedStyle}>
                    {entry.status} · {entry.attempts} attempts
                  </div>
                </div>
                {entry.status === "Pending" && (
                  <div style={{ display: "flex", gap: 8 }}>
                    <button
                      type="button"
                      data-testid="retry-dead-letter"
                      style={buttonStyle}
                      onClick={() => retryDeadLetter(entry.id)}
                    >
                      Retry
                    </button>
                    <button
                      type="button"
                      data-testid="dismiss-dead-letter"
                      style={buttonStyle}
                      onClick={() => dismissDeadLetter(entry.id)}
                    >
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </section>

        <section style={panelStyle}>
          <SectionTitle detail="Replay a selected date range as a separate synchronization run.">
            Backfill
          </SectionTitle>
          <div
            style={{
              display: "flex",
              alignItems: "end",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <div>
              <label
                htmlFor="backfill-start"
                style={{ display: "block", fontSize: 12, marginBottom: 5 }}
              >
                Start date
              </label>
              <input
                id="backfill-start"
                type="date"
                data-testid="backfill-start"
                value={backfillStart}
                onChange={(event) => setBackfillStart(event.target.value)}
                style={inputStyle}
              />
            </div>
            <div>
              <label
                htmlFor="backfill-end"
                style={{ display: "block", fontSize: 12, marginBottom: 5 }}
              >
                End date
              </label>
              <input
                id="backfill-end"
                type="date"
                data-testid="backfill-end"
                value={backfillEnd}
                onChange={(event) => setBackfillEnd(event.target.value)}
                style={inputStyle}
              />
            </div>
            <button
              type="button"
              data-testid="start-backfill"
              style={primaryButtonStyle}
              onClick={startBackfill}
            >
              Start backfill
            </button>
          </div>
        </section>

        <section style={panelStyle}>
          <SectionTitle detail="Resume synchronization from the last committed cursor.">
            Checkpoint and rollback
          </SectionTitle>
          <p data-testid="checkpoint">
            Current checkpoint: <strong>{checkpoints[tenant]}</strong>
          </p>
          <button
            type="button"
            data-testid="rollback-run"
            style={buttonStyle}
            onClick={rollbackLatestRun}
          >
            Roll back latest eligible run
          </button>
        </section>

        <section style={panelStyle} data-testid="run-history">
          <SectionTitle detail="Execution history for the active tenant only.">
            Run history
          </SectionTitle>
          {tenantRuns.length === 0 ? (
            <p style={mutedStyle}>No synchronization runs yet.</p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ background: "#f8fafc", textAlign: "left" }}>
                    {[
                      "Run ID",
                      "Mode",
                      "Status",
                      "Timestamp",
                      "Processed",
                      "Created",
                      "Updated",
                      "Failed",
                      "Checkpoint",
                    ].map((heading) => (
                      <th key={heading} style={{ padding: 9, fontSize: 12 }}>
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {tenantRuns.map((run) => (
                    <tr key={run.id}>
                      <td
                        style={{ padding: 9, borderTop: "1px solid #e2e8f0" }}
                      >
                        {run.id}
                        {run.rolledBack ? " (rolled back)" : ""}
                      </td>
                      <td
                        style={{ padding: 9, borderTop: "1px solid #e2e8f0" }}
                      >
                        {run.mode}
                      </td>
                      <td
                        style={{ padding: 9, borderTop: "1px solid #e2e8f0" }}
                      >
                        {run.status}
                      </td>
                      <td
                        style={{ padding: 9, borderTop: "1px solid #e2e8f0" }}
                      >
                        {formatDate(run.timestamp)}
                      </td>
                      <td
                        style={{ padding: 9, borderTop: "1px solid #e2e8f0" }}
                      >
                        {run.processed}
                      </td>
                      <td
                        style={{ padding: 9, borderTop: "1px solid #e2e8f0" }}
                      >
                        {run.created}
                      </td>
                      <td
                        style={{ padding: 9, borderTop: "1px solid #e2e8f0" }}
                      >
                        {run.updated}
                      </td>
                      <td
                        style={{ padding: 9, borderTop: "1px solid #e2e8f0" }}
                      >
                        {run.failed}
                      </td>
                      <td
                        style={{ padding: 9, borderTop: "1px solid #e2e8f0" }}
                      >
                        {run.checkpoint}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section style={panelStyle}>
          <SectionTitle detail="Compare execution metrics between two runs in this tenant.">
            Run comparison
          </SectionTitle>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: 12,
              marginBottom: 14,
            }}
          >
            <div>
              <label
                htmlFor="compare-run-a"
                style={{ display: "block", fontSize: 12, marginBottom: 5 }}
              >
                First run
              </label>
              <select
                id="compare-run-a"
                data-testid="compare-run-a"
                value={compareA}
                onChange={(event) => setCompareA(event.target.value)}
                style={inputStyle}
              >
                {tenantRuns.map((run) => (
                  <option key={run.id} value={run.id}>
                    {run.id} · {run.mode}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="compare-run-b"
                style={{ display: "block", fontSize: 12, marginBottom: 5 }}
              >
                Second run
              </label>
              <select
                id="compare-run-b"
                data-testid="compare-run-b"
                value={compareB}
                onChange={(event) => setCompareB(event.target.value)}
                style={inputStyle}
              >
                {tenantRuns.map((run) => (
                  <option key={run.id} value={run.id}>
                    {run.id} · {run.mode}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div data-testid="run-comparison">
            {!comparison ? (
              <p role="status" style={mutedStyle}>
                Select two different runs from the active tenant to compare
                them.
              </p>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr style={{ textAlign: "left", background: "#f8fafc" }}>
                      <th style={{ padding: 9 }}>Metric</th>
                      <th style={{ padding: 9 }}>{comparison.first.id}</th>
                      <th style={{ padding: 9 }}>{comparison.second.id}</th>
                      <th style={{ padding: 9 }}>Difference</th>
                    </tr>
                  </thead>
                  <tbody>
                    {["processed", "created", "updated", "failed"].map(
                      (metric) => (
                        <tr key={metric}>
                          <td
                            style={{
                              padding: 9,
                              borderTop: "1px solid #e2e8f0",
                            }}
                          >
                            {metric}
                          </td>
                          <td
                            style={{
                              padding: 9,
                              borderTop: "1px solid #e2e8f0",
                            }}
                          >
                            {comparison.first[metric]}
                          </td>
                          <td
                            style={{
                              padding: 9,
                              borderTop: "1px solid #e2e8f0",
                            }}
                          >
                            {comparison.second[metric]}
                          </td>
                          <td
                            style={{
                              padding: 9,
                              borderTop: "1px solid #e2e8f0",
                            }}
                          >
                            {comparison.differences[metric] > 0 ? "+" : ""}
                            {comparison.differences[metric]}
                          </td>
                        </tr>
                      ),
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        <p
          role="status"
          aria-live="polite"
          style={{ color: "#2454a6", minHeight: 22 }}
        >
          {message}
        </p>
      </div>
    </main>
  );
}

