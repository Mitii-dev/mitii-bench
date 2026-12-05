import { useMemo, useState } from "react";

const TODAY = "2026-12-04";

const INITIAL_CLAIMS = [
  {
    id: "CLM-2026-1042",
    claimant: "Aarav Sharma",
    type: "Auto",
    policy: "POL-A-8831",
    submitted: "2026-11-28",
    incidentDate: "2026-11-25",
    amount: 48500,
    coverage: 60000,
    status: "Pending Review",
    validation: {
      identity: true,
      policy: true,
      coverage: true,
      incidentDate: true,
      amount: true,
    },
    decision: null,
    appeal: null,
  },
  {
    id: "CLM-2026-1043",
    claimant: "Meera Nair",
    type: "Health",
    policy: "POL-H-2910",
    submitted: "2026-11-27",
    incidentDate: "2026-11-18",
    amount: 128000,
    coverage: 100000,
    status: "Pending Review",
    validation: {
      identity: true,
      policy: true,
      coverage: false,
      incidentDate: true,
      amount: true,
    },
    decision: null,
    appeal: null,
  },
  {
    id: "CLM-2026-1044",
    claimant: "Rohan Das",
    type: "Property",
    policy: "POL-P-5012",
    submitted: "2026-11-24",
    incidentDate: "2026-11-20",
    amount: 215000,
    coverage: 250000,
    status: "Approved",
    validation: {
      identity: true,
      policy: true,
      coverage: true,
      incidentDate: true,
      amount: true,
    },
    decision: {
      outcome: "Approved",
      decisionRationale: "Damage verified against the policy coverage.",
      decidedAt: "2026-11-29",
    },
    appeal: null,
  },
  {
    id: "CLM-2026-1045",
    claimant: "Priya Menon",
    type: "Auto",
    policy: "POL-A-7721",
    submitted: "2026-11-21",
    incidentDate: "2026-11-15",
    amount: 76000,
    coverage: 90000,
    status: "Denied",
    validation: {
      identity: true,
      policy: true,
      coverage: true,
      incidentDate: true,
      amount: true,
    },
    decision: {
      outcome: "Denied",
      decisionRationale:
        "Submitted repair documentation did not establish covered damage.",
      decidedAt: "2026-11-26",
    },
    appeal: {
      id: "APL-1045",
      reason: "Additional repair evidence is now available.",
      submittedAt: "2026-11-30",
      status: "Submitted",
      reviewerNotes: "",
      resolutionRationale: "",
    },
  },
  {
    id: "CLM-2026-1046",
    claimant: "Kabir Iyer",
    type: "Health",
    policy: "POL-H-1180",
    submitted: "2026-11-19",
    incidentDate: "2026-11-10",
    amount: 32000,
    coverage: 50000,
    status: "More Information Required",
    validation: {
      identity: true,
      policy: true,
      coverage: true,
      incidentDate: true,
      amount: true,
    },
    decision: {
      outcome: "More Information Required",
      decisionRationale: "A detailed discharge summary is required.",
      decidedAt: "2026-11-23",
    },
    appeal: null,
  },
];

const INITIAL_EVIDENCE = [
  {
    id: "EV-1042-1",
    claimId: "CLM-2026-1042",
    name: "Accident report",
    type: "Incident Report",
    submittedAt: "2026-11-26",
    required: true,
    reviewStatus: "Pending Review",
    notes: "",
  },
  {
    id: "EV-1042-2",
    claimId: "CLM-2026-1042",
    name: "Vehicle damage photographs",
    type: "Photographs",
    submittedAt: "2026-11-27",
    required: true,
    reviewStatus: "Pending Review",
    notes: "",
  },
  {
    id: "EV-1043-1",
    claimId: "CLM-2026-1043",
    name: "Hospital invoice",
    type: "Invoice",
    submittedAt: "2026-11-25",
    required: true,
    reviewStatus: "Accepted",
    notes: "Invoice is legible and itemized.",
  },
  {
    id: "EV-1043-2",
    claimId: "CLM-2026-1043",
    name: "Discharge summary",
    type: "Medical Record",
    submittedAt: "2026-11-26",
    required: true,
    reviewStatus: "Rejected",
    notes: "The document is incomplete.",
  },
  {
    id: "EV-1044-1",
    claimId: "CLM-2026-1044",
    name: "Property inspection report",
    type: "Inspection",
    submittedAt: "2026-11-25",
    required: true,
    reviewStatus: "Accepted",
    notes: "Inspection confirms the reported damage.",
  },
  {
    id: "EV-1045-1",
    claimId: "CLM-2026-1045",
    name: "Initial repair estimate",
    type: "Estimate",
    submittedAt: "2026-11-18",
    required: true,
    reviewStatus: "Accepted",
    notes: "Estimate reviewed during initial adjudication.",
  },
  {
    id: "EV-1045-2",
    claimId: "CLM-2026-1045",
    name: "Supplementary repair photographs",
    type: "Photographs",
    submittedAt: "2026-11-30",
    required: true,
    reviewStatus: "Pending Review",
    notes: "",
  },
  {
    id: "EV-1046-1",
    claimId: "CLM-2026-1046",
    name: "Medical certificate",
    type: "Medical Record",
    submittedAt: "2026-11-18",
    required: true,
    reviewStatus: "Accepted",
    notes: "Identity and dates verified.",
  },
];

const INITIAL_AUDIT_LOG = [
  {
    id: "AUD-1",
    claimId: "CLM-2026-1044",
    action: "Adjudication",
    description: "Claim approved. Damage verified against the policy coverage.",
    timestamp: "2026-11-29T10:30:00",
  },
  {
    id: "AUD-2",
    claimId: "CLM-2026-1045",
    action: "Adjudication",
    description: "Claim denied after initial evidence review.",
    timestamp: "2026-11-26T14:15:00",
  },
  {
    id: "AUD-3",
    claimId: "CLM-2026-1045",
    action: "Appeal",
    description: "Appeal submitted with additional repair evidence.",
    timestamp: "2026-11-30T09:00:00",
  },
];

const VALIDATION_FIELDS = [
  ["identity", "Claimant identity verified"],
  ["policy", "Policy is active"],
  ["coverage", "Claim is within policy coverage"],
  ["incidentDate", "Incident date is valid"],
  ["amount", "Claim amount is valid"],
];

const STATUS_COLORS = {
  "Pending Review": "#d97706",
  Approved: "#15803d",
  Denied: "#dc2626",
  "More Information Required": "#7c3aed",
  "Pending Review ": "#d97706",
  Accepted: "#15803d",
  Rejected: "#dc2626",
  "Additional Information Required": "#7c3aed",
  Submitted: "#2563eb",
  "Under Review": "#d97706",
  Upheld: "#dc2626",
  Overturned: "#15803d",
};

function money(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

function dateLabel(value) {
  if (!value) return "—";
  return new Date(`${value}T00:00:00.000Z`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function validateClaim(claim) {
  const checks = claim.validation;
  const failed = VALIDATION_FIELDS.filter(([key]) => !checks[key]);

  return {
    valid: failed.length === 0,
    failed,
    message: failed.length
      ? `Resolve: ${failed.map(([, label]) => label).join(", ")}.`
      : "All claim validation checks passed.",
  };
}

function Status({ value }) {
  const color = STATUS_COLORS[value] || "#64748b";

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        padding: "5px 9px",
        borderRadius: 20,
        background: `${color}18`,
        color,
        fontSize: 12,
        fontWeight: 700,
        whiteSpace: "nowrap",
      }}
    >
      {value}
    </span>
  );
}

const initialStyle = {
  page: {
    minHeight: "100vh",
    background: "#f3f5f9",
    color: "#172033",
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif",
    padding: "28px",
  },
  panel: {
    background: "#fff",
    border: "1px solid #e5e9f0",
    borderRadius: 14,
    padding: 20,
    boxShadow: "0 3px 14px rgba(20,35,60,.035)",
  },
  muted: { color: "#718096", fontSize: 13 },
  input: {
    width: "100%",
    boxSizing: "border-box",
    border: "1px solid #d9e0ea",
    borderRadius: 8,
    padding: "10px 12px",
    font: "inherit",
    background: "#fff",
    color: "#172033",
  },
  button: {
    border: 0,
    borderRadius: 8,
    padding: "10px 14px",
    background: "#243b64",
    color: "#fff",
    fontWeight: 700,
    cursor: "pointer",
  },
};

export function App() {
  const [claims, setClaims] = useState(INITIAL_CLAIMS);
  const [evidence, setEvidence] = useState(INITIAL_EVIDENCE);
  const [auditLog, setAuditLog] = useState(INITIAL_AUDIT_LOG);
  const [selectedId, setSelectedId] = useState(INITIAL_CLAIMS[0].id);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [activeView, setActiveView] = useState("dashboard");
  const [decision, setDecision] = useState("Approved");
  const [decisionRationale, setDecisionRationale] = useState("");
  const [appealReason, setAppealReason] = useState("");
  const [appealNotes, setAppealNotes] = useState("");
  const [appealRationale, setAppealRationale] = useState("");
  const [evidenceNotes, setEvidenceNotes] = useState({});
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const selectedClaim = claims.find((claim) => claim.id === selectedId);

  const visibleClaims = useMemo(() => {
    const query = search.trim().toLowerCase();

    return claims.filter((claim) => {
      const matchesSearch =
        !query ||
        claim.id.toLowerCase().includes(query) ||
        claim.claimant.toLowerCase().includes(query);
      const matchesStatus =
        statusFilter === "All" || claim.status === statusFilter;
      const matchesType = typeFilter === "All" || claim.type === typeFilter;

      return matchesSearch && matchesStatus && matchesType;
    });
  }, [claims, search, statusFilter, typeFilter]);

  const selectedEvidence = evidence.filter(
    (item) => item.claimId === selectedId,
  );

  const selectedAudit = auditLog
    .filter((entry) => entry.claimId === selectedId)
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  const counts = {
    total: claims.length,
    pending: claims.filter((claim) => claim.status === "Pending Review").length,
    approved: claims.filter((claim) => claim.status === "Approved").length,
    denied: claims.filter((claim) => claim.status === "Denied").length,
    moreInfo: claims.filter(
      (claim) => claim.status === "More Information Required",
    ).length,
  };

  function notify(text) {
    setMessage(text);
    setError("");
  }

  function reject(messageText) {
    setError(messageText);
    setMessage("");
  }

  function recordAudit(claimId, action, description) {
    setAuditLog((current) => [
      {
        id: `AUD-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        claimId,
        action,
        description,
        timestamp: new Date().toISOString(),
      },
      ...current,
    ]);
  }

  function updateClaim(claimId, updates) {
    setClaims((current) =>
      current.map((claim) =>
        claim.id === claimId ? { ...claim, ...updates } : claim,
      ),
    );
  }

  function openClaim(claimId) {
    setSelectedId(claimId);
    setActiveView("workbench");
    setMessage("");
    setError("");
    setDecisionRationale("");
    setAppealReason("");
    setAppealNotes("");
    setAppealRationale("");
  }

  function startAppealReview() {
    if (!selectedClaim?.appeal || selectedClaim.appeal.status !== "Submitted") {
      reject("Only submitted appeals can be moved into review.");
      return;
    }

    updateClaim(selectedId, {
      appeal: {
        ...selectedClaim.appeal,
        status: "Under Review",
      },
    });

    recordAudit(selectedId, "Appeal Review", "Appeal moved to Under Review.");
    notify("Appeal moved to Under Review.");
  }

  function runValidation() {
    if (!selectedClaim) return;

    const result = validateClaim(selectedClaim);

    recordAudit(
      selectedId,
      "Validation",
      result.valid
        ? "All claim validation checks passed."
        : `Validation failed: ${result.failed.map(([, label]) => label).join(", ")}.`,
    );

    if (result.valid) {
      notify(result.message);
    } else {
      reject(result.message);
    }
  }

  function reviewEvidence(item, nextStatus) {
    const notes = (evidenceNotes[item.id] ?? item.notes).trim();

    if (!notes) {
      reject("Add reviewer notes before updating an evidence item.");
      return;
    }

    setEvidence((current) =>
      current.map((entry) =>
        entry.id === item.id
          ? { ...entry, reviewStatus: nextStatus, notes }
          : entry,
      ),
    );

    recordAudit(
      selectedId,
      "Evidence Review",
      `${item.name} marked ${nextStatus}. Reviewer note: ${notes}`,
    );

    notify(`${item.name} updated to ${nextStatus}.`);
  }

  function adjudicateClaim() {
    if (!selectedClaim) return;

    const validation = validateClaim(selectedClaim);
    const incompleteEvidence = selectedEvidence.filter(
      (item) => item.required && item.reviewStatus !== "Accepted",
    );

    if (decision !== "More Information Required") {
      if (!validation.valid) {
        reject(
          "Resolve all failed claim validation checks before a final decision.",
        );
        return;
      }

      if (incompleteEvidence.length > 0) {
        reject(
          "Complete the required evidence review before a final decision.",
        );
        return;
      }
    }

    const rationale = decisionRationale.trim();

    if (!rationale) {
      reject("A decision rationale is required.");
      return;
    }

    if (
      !["Approved", "Denied", "More Information Required"].includes(decision)
    ) {
      reject("Select a valid adjudication outcome.");
      return;
    }

    const decidedAt = TODAY;
    const nextStatus = decision;

    updateClaim(selectedId, {
      status: nextStatus,
      decision: {
        outcome: nextStatus,
        decisionRationale: rationale,
        decidedAt,
      },
    });

    recordAudit(selectedId, "Adjudication", `${nextStatus}: ${rationale}`);

    setDecisionRationale("");
    notify(`Claim ${selectedId} updated: ${nextStatus}.`);
  }

  function submitAppeal() {
    if (!selectedClaim || selectedClaim.status !== "Denied") {
      reject("Only denied claims can receive an appeal.");
      return;
    }

    if (
      selectedClaim.appeal &&
      selectedClaim.appeal.status !== "Upheld" &&
      selectedClaim.appeal.status !== "Overturned"
    ) {
      reject("This claim already has an active appeal.");
      return;
    }

    const reason = appealReason.trim();

    if (!reason) {
      reject("Enter an appeal reason before submitting.");
      return;
    }

    const appeal = {
      id: `APL-${selectedId.slice(-4)}-${Date.now().toString().slice(-4)}`,
      reason,
      submittedAt: TODAY,
      status: "Submitted",
      reviewerNotes: "",
      resolutionRationale: "",
    };

    updateClaim(selectedId, { appeal });

    recordAudit(selectedId, "Appeal", `Appeal submitted: ${reason}`);

    setAppealReason("");
    notify("Appeal submitted successfully.");
  }

  function resolveAppeal(outcome) {
    if (!selectedClaim?.appeal) {
      reject("There is no appeal to resolve.");
      return;
    }
    if (selectedClaim.appeal.status !== "Under Review") {
      reject("Move the submitted appeal into review before resolving it.");
      return;
    }

    const notes = appealNotes.trim();
    const rationale = appealRationale.trim();

    if (!notes || !rationale) {
      reject("Reviewer notes and a resolution rationale are required.");
      return;
    }

    if (!["Upheld", "Overturned"].includes(outcome)) {
      reject("Select a valid appeal resolution.");
      return;
    }

    const appeal = {
      ...selectedClaim.appeal,
      status: outcome,
      reviewerNotes: notes,
      resolutionRationale: rationale,
      resolvedAt: TODAY,
    };

    updateClaim(selectedId, {
      appeal,
      status: outcome === "Overturned" ? "Approved" : "Denied",
      decision:
        outcome === "Overturned"
          ? {
              outcome: "Approved",
              decisionRationale: `Appeal overturned: ${rationale}`,
              decidedAt: TODAY,
            }
          : selectedClaim.decision,
    });

    recordAudit(selectedId, "Appeal Resolution", `${outcome}: ${rationale}`);

    setAppealNotes("");
    setAppealRationale("");
    notify(`Appeal resolved: ${outcome}.`);
  }

  function resetData() {
    setClaims(INITIAL_CLAIMS);
    setEvidence(INITIAL_EVIDENCE);
    setAuditLog(INITIAL_AUDIT_LOG);
    setSelectedId(INITIAL_CLAIMS[0].id);
    setSearch("");
    setStatusFilter("All");
    setTypeFilter("All");
    setActiveView("dashboard");
    setDecision("Approved");
    setDecisionRationale("");
    setAppealReason("");
    setAppealNotes("");
    setAppealRationale("");
    setEvidenceNotes({});
    setMessage("Demo data has been restored.");
    setError("");
  }

  const cardStyle = {
    ...initialStyle.panel,
    padding: 18,
  };

  const sectionTitle = {
    fontSize: 16,
    fontWeight: 800,
    margin: "0 0 14px",
  };

  const fieldLabel = {
    display: "block",
    fontSize: 12,
    fontWeight: 700,
    color: "#526078",
    marginBottom: 6,
  };

  const secondaryButton = {
    ...initialStyle.button,
    background: "#edf1f7",
    color: "#34445f",
  };

  function Metric({ label, value, color }) {
    return (
      <div style={cardStyle}>
        <div style={initialStyle.muted}>{label}</div>
        <div
          style={{
            fontSize: 27,
            fontWeight: 800,
            color: color || "#172033",
            marginTop: 8,
          }}
        >
          {value}
        </div>
      </div>
    );
  }

  return (
    <main style={initialStyle.page}>
      <div style={{ maxWidth: 1440, margin: "0 auto" }}>
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 16,
            flexWrap: "wrap",
            marginBottom: 26,
          }}
        >
          <div>
            <div
              style={{
                color: "#64748b",
                fontSize: 11,
                fontWeight: 800,
                letterSpacing: 2,
                textTransform: "uppercase",
              }}
            >
              Insurance Operations
            </div>
            <h1 style={{ fontSize: 28, margin: "6px 0", letterSpacing: -1 }}>
              Claims Adjudication Workbench
            </h1>
            <p style={{ ...initialStyle.muted, margin: 0 }}>
              Review, validate, decide, and manage claim appeals.
            </p>
          </div>
          <div style={{ display: "flex", gap: 9 }}>
            {activeView === "workbench" && (
              <button
                style={secondaryButton}
                onClick={() => {
                  setActiveView("dashboard");
                  setMessage("");
                  setError("");
                }}
              >
                ← Claims dashboard
              </button>
            )}
            <button style={secondaryButton} onClick={resetData}>
              Reset demo data
            </button>
          </div>
        </header>

        {(message || error) && (
          <div
            role={error ? "alert" : "status"}
            style={{
              padding: "12px 15px",
              borderRadius: 9,
              marginBottom: 18,
              background: error ? "#fff1f0" : "#ecfdf3",
              color: error ? "#b42318" : "#166534",
              border: `1px solid ${error ? "#fecaca" : "#bbf7d0"}`,
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            {error || message}
          </div>
        )}

        {activeView === "dashboard" ? (
          <>
            <section
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))",
                gap: 14,
                marginBottom: 20,
              }}
            >
              <Metric label="Total claims" value={counts.total} />
              <Metric
                label="Pending review"
                value={counts.pending}
                color="#b45309"
              />
              <Metric
                label="Approved"
                value={counts.approved}
                color="#15803d"
              />
              <Metric label="Denied" value={counts.denied} color="#dc2626" />
              <Metric
                label="More information required"
                value={counts.moreInfo}
                color="#7c3aed"
              />
            </section>

            <section style={initialStyle.panel}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 12,
                  marginBottom: 18,
                }}
              >
                <div>
                  <h2 style={{ margin: 0, fontSize: 18 }}>Claims queue</h2>
                  <p style={{ ...initialStyle.muted, margin: "5px 0 0" }}>
                    Select a claim to open its adjudication workbench.
                  </p>
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <input
                    aria-label="Search claims"
                    placeholder="Search reference or claimant"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    style={{ ...initialStyle.input, width: 230 }}
                  />
                  <select
                    aria-label="Filter by claim status"
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}
                    style={{ ...initialStyle.input, width: 180 }}
                  >
                    <option>All</option>
                    <option>Pending Review</option>
                    <option>Approved</option>
                    <option>Denied</option>
                    <option>More Information Required</option>
                  </select>
                  <select
                    aria-label="Filter by claim type"
                    value={typeFilter}
                    onChange={(event) => setTypeFilter(event.target.value)}
                    style={{ ...initialStyle.input, width: 140 }}
                  >
                    <option>All</option>
                    <option>Auto</option>
                    <option>Health</option>
                    <option>Property</option>
                  </select>
                </div>
              </div>

              <div style={{ overflowX: "auto" }}>
                <table
                  style={{
                    width: "100%",
                    borderCollapse: "collapse",
                    textAlign: "left",
                    fontSize: 13,
                    minWidth: 850,
                  }}
                >
                  <thead>
                    <tr style={{ background: "#f8fafc", color: "#64748b" }}>
                      {[
                        "Claim reference",
                        "Claimant",
                        "Type",
                        "Submitted amount",
                        "Submitted",
                        "Status",
                        "",
                      ].map((heading) => (
                        <th
                          key={heading}
                          style={{
                            padding: 12,
                            fontSize: 11,
                            textTransform: "uppercase",
                            letterSpacing: 0.5,
                          }}
                        >
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {visibleClaims.map((claim) => (
                      <tr
                        key={claim.id}
                        style={{ borderTop: "1px solid #edf0f4" }}
                      >
                        <td style={{ padding: 13, fontWeight: 800 }}>
                          {claim.id}
                        </td>
                        <td style={{ padding: 13 }}>{claim.claimant}</td>
                        <td style={{ padding: 13 }}>{claim.type}</td>
                        <td style={{ padding: 13, fontWeight: 700 }}>
                          {money(claim.amount)}
                        </td>
                        <td style={{ padding: 13 }}>
                          {dateLabel(claim.submitted)}
                        </td>
                        <td style={{ padding: 13 }}>
                          <Status value={claim.status} />
                        </td>
                        <td style={{ padding: 13 }}>
                          <button
                            style={{
                              ...initialStyle.button,
                              padding: "8px 11px",
                            }}
                            onClick={() => openClaim(claim.id)}
                          >
                            Review claim
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {visibleClaims.length === 0 && (
                  <p
                    style={{
                      textAlign: "center",
                      padding: 30,
                      ...initialStyle.muted,
                    }}
                  >
                    No claims match the current filters.
                  </p>
                )}
              </div>
            </section>
          </>
        ) : selectedClaim ? (
          <>
            <section
              style={{
                ...initialStyle.panel,
                display: "flex",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 18,
                marginBottom: 18,
              }}
            >
              <div>
                <div style={initialStyle.muted}>Claim reference</div>
                <h2 style={{ margin: "5px 0", fontSize: 22 }}>
                  {selectedClaim.id}
                </h2>
                <div style={initialStyle.muted}>
                  {selectedClaim.claimant} · {selectedClaim.type} ·{" "}
                  {selectedClaim.policy}
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <Status value={selectedClaim.status} />
                <div>
                  <div style={initialStyle.muted}>Claimed amount</div>
                  <strong style={{ fontSize: 20 }}>
                    {money(selectedClaim.amount)}
                  </strong>
                </div>
                <div>
                  <div style={initialStyle.muted}>Coverage limit</div>
                  <strong style={{ fontSize: 20 }}>
                    {money(selectedClaim.coverage)}
                  </strong>
                </div>
              </div>
            </section>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "minmax(0,1.3fr) minmax(300px,.7fr)",
                gap: 18,
                alignItems: "start",
              }}
            >
              <div style={{ display: "grid", gap: 18 }}>
                <section style={initialStyle.panel}>
                  <h3 style={sectionTitle}>Claim validation</h3>
                  <p style={initialStyle.muted}>
                    Verify eligibility and claim information before making a
                    decision.
                  </p>
                  <div style={{ display: "grid", gap: 10, margin: "16px 0" }}>
                    {VALIDATION_FIELDS.map(([key, label]) => (
                      <div
                        key={key}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          gap: 10,
                          padding: 11,
                          borderRadius: 8,
                          background: "#f8fafc",
                        }}
                      >
                        <span style={{ fontSize: 13 }}>{label}</span>
                        <strong
                          style={{
                            color: selectedClaim.validation[key]
                              ? "#15803d"
                              : "#dc2626",
                            fontSize: 12,
                          }}
                        >
                          {selectedClaim.validation[key] ? "PASS" : "FAILED"}
                        </strong>
                      </div>
                    ))}
                  </div>
                  <button style={initialStyle.button} onClick={runValidation}>
                    Run validation
                  </button>
                  <p style={{ ...initialStyle.muted, marginBottom: 0 }}>
                    {validateClaim(selectedClaim).message}
                  </p>
                </section>

                <section style={initialStyle.panel}>
                  <h3 style={sectionTitle}>Evidence Review</h3>
                  {selectedEvidence.length === 0 ? (
                    <p style={initialStyle.muted}>
                      No evidence has been submitted.
                    </p>
                  ) : (
                    <div style={{ display: "grid", gap: 12 }}>
                      {selectedEvidence.map((item) => (
                        <article
                          key={item.id}
                          style={{
                            border: "1px solid #e7ebf1",
                            borderRadius: 10,
                            padding: 14,
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              gap: 10,
                              flexWrap: "wrap",
                            }}
                          >
                            <div>
                              <strong>{item.name}</strong>
                              <div style={initialStyle.muted}>
                                {item.type} · Submitted{" "}
                                {dateLabel(item.submittedAt)}
                                {item.required ? " · Required" : " · Optional"}
                              </div>
                            </div>
                            <Status value={item.reviewStatus} />
                          </div>
                          <label style={{ ...fieldLabel, marginTop: 13 }}>
                            Reviewer notes
                          </label>
                          <textarea
                            aria-label={`Reviewer notes for ${item.name}`}
                            rows={2}
                            value={evidenceNotes[item.id] ?? item.notes}
                            onChange={(event) =>
                              setEvidenceNotes((current) => ({
                                ...current,
                                [item.id]: event.target.value,
                              }))
                            }
                            style={{
                              ...initialStyle.input,
                              resize: "vertical",
                            }}
                          />
                          <div
                            style={{
                              display: "flex",
                              flexWrap: "wrap",
                              gap: 7,
                              marginTop: 10,
                            }}
                          >
                            {[
                              "Accepted",
                              "Rejected",
                              "Additional Information Required",
                            ].map((nextStatus) => (
                              <button
                                key={nextStatus}
                                style={{
                                  ...(nextStatus === "Accepted"
                                    ? initialStyle.button
                                    : secondaryButton),
                                  padding: "8px 10px",
                                  fontSize: 12,
                                }}
                                onClick={() => reviewEvidence(item, nextStatus)}
                              >
                                {nextStatus}
                              </button>
                            ))}
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </section>

                <section style={initialStyle.panel}>
                  <h3 style={sectionTitle}>Adjudication Decision</h3>
                  {selectedClaim.decision && (
                    <div
                      style={{
                        background: "#f8fafc",
                        borderRadius: 9,
                        padding: 13,
                        marginBottom: 15,
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                        }}
                      >
                        <strong>Recorded decision</strong>
                        <Status value={selectedClaim.decision.outcome} />
                      </div>
                      <p style={{ fontSize: 13, marginBottom: 5 }}>
                        {selectedClaim.decision.decisionRationale}
                      </p>
                      <div style={initialStyle.muted}>
                        Decided {dateLabel(selectedClaim.decision.decidedAt)}
                      </div>
                    </div>
                  )}

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))",
                      gap: 12,
                      marginBottom: 14,
                    }}
                  >
                    <div>
                      <label style={fieldLabel}>Claim amount</label>
                      <strong>{money(selectedClaim.amount)}</strong>
                    </div>
                    <div>
                      <label style={fieldLabel}>Eligible coverage amount</label>
                      <strong>{money(selectedClaim.coverage)}</strong>
                    </div>
                  </div>

                  <label style={fieldLabel}>Decision outcome</label>
                  <select
                    aria-label="Decision outcome"
                    value={decision}
                    onChange={(event) => setDecision(event.target.value)}
                    style={{ ...initialStyle.input, marginBottom: 13 }}
                  >
                    <option>Approved</option>
                    <option>Denied</option>
                    <option>More Information Required</option>
                  </select>

                  <label style={fieldLabel}>
                    Decision rationale (required)
                  </label>
                  <textarea
                    aria-label="Decision rationale"
                    rows={3}
                    placeholder="Explain the basis for this decision..."
                    value={decisionRationale}
                    onChange={(event) =>
                      setDecisionRationale(event.target.value)
                    }
                    style={{
                      ...initialStyle.input,
                      resize: "vertical",
                      marginBottom: 13,
                    }}
                  />

                  <button style={initialStyle.button} onClick={adjudicateClaim}>
                    Record adjudication decision
                  </button>
                  <p style={{ ...initialStyle.muted, marginBottom: 0 }}>
                    Final decisions require passed validation and accepted
                    required evidence.
                  </p>
                </section>
              </div>

              <aside style={{ display: "grid", gap: 18 }}>
                <section style={initialStyle.panel}>
                  <h3 style={sectionTitle}>Claim details</h3>
                  {[
                    ["Claimant", selectedClaim.claimant],
                    ["Policy number", selectedClaim.policy],
                    ["Claim type", selectedClaim.type],
                    ["Incident date", dateLabel(selectedClaim.incidentDate)],
                    ["Submission date", dateLabel(selectedClaim.submitted)],
                    ["Claim amount", money(selectedClaim.amount)],
                    ["Coverage limit", money(selectedClaim.coverage)],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: 12,
                        padding: "9px 0",
                        borderBottom: "1px solid #edf0f4",
                        fontSize: 12,
                      }}
                    >
                      <span style={initialStyle.muted}>{label}</span>
                      <strong style={{ textAlign: "right" }}>{value}</strong>
                    </div>
                  ))}
                </section>

                <section style={initialStyle.panel}>
                  <h3 style={sectionTitle}>Appeals</h3>
                  {selectedClaim.appeal ? (
                    <>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                        }}
                      >
                        <strong>{selectedClaim.appeal.id}</strong>
                        <Status value={selectedClaim.appeal.status} />
                      </div>
                      <p style={{ fontSize: 13 }}>
                        {selectedClaim.appeal.reason}
                      </p>
                      <div style={initialStyle.muted}>
                        Submitted {dateLabel(selectedClaim.appeal.submittedAt)}
                      </div>

                      {selectedClaim.appeal.status === "Submitted" ||
                      selectedClaim.appeal.status === "Under Review" ? (
                        <>
                          {selectedClaim.appeal.status === "Submitted" && (
                            <button
                              style={{ ...secondaryButton, marginTop: 12 }}
                              onClick={startAppealReview}
                            >
                              Mark Under Review
                            </button>
                          )}
                          <label style={{ ...fieldLabel, marginTop: 14 }}>
                            Reviewer notes
                          </label>
                          <textarea
                            aria-label="Appeal reviewer notes"
                            rows={2}
                            value={appealNotes}
                            onChange={(event) =>
                              setAppealNotes(event.target.value)
                            }
                            style={{
                              ...initialStyle.input,
                              resize: "vertical",
                            }}
                          />
                          <label style={{ ...fieldLabel, marginTop: 10 }}>
                            Resolution rationale
                          </label>
                          <textarea
                            aria-label="Appeal resolution rationale"
                            rows={3}
                            value={appealRationale}
                            onChange={(event) =>
                              setAppealRationale(event.target.value)
                            }
                            style={{
                              ...initialStyle.input,
                              resize: "vertical",
                            }}
                          />
                          <div
                            style={{ display: "grid", gap: 8, marginTop: 10 }}
                          >
                            <button
                              style={initialStyle.button}
                              onClick={() => resolveAppeal("Overturned")}
                            >
                              Overturn appeal
                            </button>
                            <button
                              style={secondaryButton}
                              onClick={() => resolveAppeal("Upheld")}
                            >
                              Uphold appeal
                            </button>
                          </div>
                        </>
                      ) : (
                        <div style={{ marginTop: 12, fontSize: 13 }}>
                          <p>
                            <strong>Reviewer notes:</strong>{" "}
                            {selectedClaim.appeal.reviewerNotes || "—"}
                          </p>
                          <p>
                            <strong>Resolution:</strong>{" "}
                            {selectedClaim.appeal.resolutionRationale || "—"}
                          </p>
                        </div>
                      )}
                    </>
                  ) : selectedClaim.status === "Denied" ? (
                    <>
                      <label style={fieldLabel}>Appeal reason</label>
                      <textarea
                        aria-label="Appeal reason"
                        rows={3}
                        placeholder="Explain why the decision should be reviewed..."
                        value={appealReason}
                        onChange={(event) =>
                          setAppealReason(event.target.value)
                        }
                        style={{ ...initialStyle.input, resize: "vertical" }}
                      />
                      <button
                        style={{ ...initialStyle.button, marginTop: 10 }}
                        onClick={submitAppeal}
                      >
                        Submit appeal
                      </button>
                    </>
                  ) : (
                    <p style={initialStyle.muted}>
                      Appeals can be submitted for denied claims.
                    </p>
                  )}
                </section>

                <section style={initialStyle.panel}>
                  <h3 style={sectionTitle}>Audit history</h3>
                  {selectedAudit.length === 0 ? (
                    <p style={initialStyle.muted}>
                      No audit activity recorded yet.
                    </p>
                  ) : (
                    <div style={{ display: "grid", gap: 13 }}>
                      {selectedAudit.map((entry) => (
                        <div
                          key={entry.id}
                          style={{
                            borderLeft: "2px solid #cbd5e1",
                            paddingLeft: 11,
                          }}
                        >
                          <strong style={{ fontSize: 12 }}>
                            {entry.action}
                          </strong>
                          <p style={{ fontSize: 12, margin: "4px 0" }}>
                            {entry.description}
                          </p>
                          <div style={initialStyle.muted}>
                            {new Date(entry.timestamp).toLocaleString("en-IN")}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </aside>
            </div>
          </>
        ) : (
          <section style={initialStyle.panel}>
            <p>Claim not found.</p>
            <button
              style={initialStyle.button}
              onClick={() => setActiveView("dashboard")}
            >
              Return to dashboard
            </button>
          </section>
        )}
      </div>
    </main>
  );
}
