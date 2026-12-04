import { useMemo, useState } from "react";

const initialCriteria = [
  { id: "security", name: "Information Security", weight: 30 },
  { id: "compliance", name: "Regulatory Compliance", weight: 25 },
  { id: "financial", name: "Financial Stability", weight: 20 },
  { id: "continuity", name: "Business Continuity", weight: 15 },
  { id: "privacy", name: "Data Privacy", weight: 10 },
];

const initialVendors = [
  {
    id: "northstar",
    name: "Northstar Cloud Services",
    category: "Cloud Infrastructure",
    owner: "Maya Chen",
    lastReview: "2026-11-18",
    scores: {
      security: 5,
      compliance: 4,
      financial: 4,
      continuity: 4,
      privacy: 5,
    },
    evidence: [
      {
        id: "ev-ns-1",
        title: "SOC 2 Type II Report",
        type: "Audit Report",
        date: "2026-11-12",
        status: "Verified",
      },
      {
        id: "ev-ns-2",
        title: "Disaster Recovery Plan",
        type: "Policy",
        date: "2026-11-14",
        status: "Pending",
      },
    ],
    mitigations: [
      {
        id: "mit-ns-1",
        title: "Complete annual recovery exercise",
        owner: "Operations",
        dueDate: "2027-01-15",
        status: "In Progress",
      },
    ],
    reviews: [
      {
        id: "rev-ns-1",
        date: "2026-11-18",
        reviewer: "Maya Chen",
        score: 89,
        notes:
          "Security posture remains strong. Recovery exercise is in progress.",
      },
    ],
  },
  {
    id: "apex",
    name: "Apex Data Systems",
    category: "Data Processing",
    owner: "Jordan Lee",
    lastReview: "2026-10-28",
    scores: {
      security: 3,
      compliance: 3,
      financial: 4,
      continuity: 2,
      privacy: 3,
    },
    evidence: [
      {
        id: "ev-ap-1",
        title: "Penetration Test Summary",
        type: "Security Report",
        date: "2026-10-20",
        status: "Verified",
      },
      {
        id: "ev-ap-2",
        title: "Privacy Impact Assessment",
        type: "Assessment",
        date: "2026-10-22",
        status: "Pending",
      },
    ],
    mitigations: [
      {
        id: "mit-ap-1",
        title: "Resolve outstanding continuity gaps",
        owner: "Vendor Manager",
        dueDate: "2026-12-20",
        status: "Open",
      },
    ],
    reviews: [
      {
        id: "rev-ap-1",
        date: "2026-10-28",
        reviewer: "Jordan Lee",
        score: 59,
        notes: "Continuity and privacy evidence require follow-up.",
      },
    ],
  },
  {
    id: "vertex",
    name: "Vertex Office Solutions",
    category: "Business Services",
    owner: "Alex Morgan",
    lastReview: "2026-11-05",
    scores: {
      security: 4,
      compliance: 4,
      financial: 3,
      continuity: 4,
      privacy: 3,
    },
    evidence: [
      {
        id: "ev-vx-1",
        title: "Business Registration",
        type: "Certificate",
        date: "2026-10-30",
        status: "Verified",
      },
    ],
    mitigations: [],
    reviews: [
      {
        id: "rev-vx-1",
        date: "2026-11-05",
        reviewer: "Alex Morgan",
        score: 74,
        notes: "Moderate risk. Financial documentation should be refreshed.",
      },
    ],
  },
];

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f4f6fa",
    color: "#172033",
    fontFamily: "Inter, Arial, sans-serif",
    padding: "28px",
  },
  shell: { maxWidth: "1440px", margin: "0 auto" },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 16,
    flexWrap: "wrap",
    marginBottom: 24,
  },
  eyebrow: {
    color: "#667085",
    fontSize: 12,
    fontWeight: 700,
    letterSpacing: 1.2,
    textTransform: "uppercase",
  },
  title: { fontSize: 28, margin: "5px 0", letterSpacing: -0.8 },
  subtitle: { color: "#667085", margin: 0, fontSize: 14 },
  button: {
    border: 0,
    borderRadius: 8,
    padding: "10px 14px",
    background: "#263b70",
    color: "#fff",
    fontWeight: 700,
    cursor: "pointer",
  },
  secondary: {
    border: "1px solid #d9deea",
    borderRadius: 8,
    padding: "9px 12px",
    background: "#fff",
    color: "#263b70",
    fontWeight: 700,
    cursor: "pointer",
  },
  layout: {
    display: "grid",
    gridTemplateColumns: "290px minmax(0, 1fr)",
    gap: 20,
    alignItems: "start",
  },
  panel: {
    background: "#fff",
    border: "1px solid #e5e9f1",
    borderRadius: 12,
    padding: 18,
    marginBottom: 18,
    boxShadow: "0 2px 8px rgba(20, 35, 70, .035)",
  },
  panelTitle: { margin: "0 0 14px", fontSize: 16 },
  muted: { color: "#667085", fontSize: 13 },
  field: {
    display: "grid",
    gap: 6,
    fontSize: 12,
    color: "#475467",
    fontWeight: 700,
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    border: "1px solid #d9deea",
    borderRadius: 7,
    padding: "9px 10px",
    color: "#172033",
    background: "#fff",
    font: "inherit",
    fontWeight: 400,
  },
  table: { width: "100%", borderCollapse: "collapse", fontSize: 13 },
  th: {
    textAlign: "left",
    color: "#667085",
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    padding: "10px 8px",
    borderBottom: "1px solid #e8ebf2",
  },
  td: {
    padding: "11px 8px",
    borderBottom: "1px solid #edf0f5",
    verticalAlign: "middle",
  },
  metric: {
    border: "1px solid #e7eaf1",
    borderRadius: 10,
    padding: 14,
    background: "#fbfcfe",
  },
  metricValue: { fontSize: 25, fontWeight: 800, marginTop: 5 },
  error: {
    color: "#a52b35",
    background: "#fff1f1",
    border: "1px solid #f3cccc",
    borderRadius: 8,
    padding: 10,
    fontSize: 13,
    marginBottom: 12,
  },
  success: {
    color: "#176b46",
    background: "#edfaf3",
    border: "1px solid #ccebd9",
    borderRadius: 8,
    padding: 10,
    fontSize: 13,
    marginBottom: 12,
  },
};

function scoreVendor(scores, criteria) {
  if (!criteria.length) return 0;

  const totalWeight = criteria.reduce(
    (sum, criterion) => sum + Number(criterion.weight || 0),
    0,
  );

  if (totalWeight <= 0) return 0;

  const weighted = criteria.reduce((sum, criterion) => {
    const score = Number(scores[criterion.id] || 0);
    return sum + (score / 5) * Number(criterion.weight || 0);
  }, 0);

  return Math.round((weighted / totalWeight) * 100);
}

function riskLevel(score) {
  if (score >= 80) return "Low";
  if (score >= 60) return "Medium";
  return "High";
}

function riskColor(level) {
  if (level === "Low") return "#168052";
  if (level === "Medium") return "#a66a0b";
  return "#b42332";
}

function makeId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function Badge({ children, color }) {
  return (
    <span
      style={{
        display: "inline-block",
        padding: "4px 8px",
        borderRadius: 20,
        background: `${color}18`,
        color,
        fontSize: 11,
        fontWeight: 800,
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </span>
  );
}

function Section({ title, children, action }) {
  return (
    <section style={styles.panel}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          marginBottom: 14,
        }}
      >
        <h2 style={styles.panelTitle}>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function App() {
  const [vendors, setVendors] = useState(initialVendors);
  const [selectedId, setSelectedId] = useState("northstar");
  const [criteria, setCriteria] = useState(initialCriteria);
  const [scoresByVendor, setScoresByVendor] = useState(() =>
    Object.fromEntries(
      initialVendors.map((vendor) => [vendor.id, vendor.scores]),
    ),
  );
  const [evidenceByVendor, setEvidenceByVendor] = useState(() =>
    Object.fromEntries(
      initialVendors.map((vendor) => [vendor.id, vendor.evidence]),
    ),
  );
  const [mitigationsByVendor, setMitigationsByVendor] = useState(() =>
    Object.fromEntries(
      initialVendors.map((vendor) => [vendor.id, vendor.mitigations]),
    ),
  );
  const [reviewsByVendor, setReviewsByVendor] = useState(() =>
    Object.fromEntries(
      initialVendors.map((vendor) => [vendor.id, vendor.reviews]),
    ),
  );
  const [savedScores, setSavedScores] = useState(() =>
    Object.fromEntries(
      initialVendors.map((vendor) => [
        vendor.id,
        scoreVendor(vendor.scores, initialCriteria),
      ]),
    ),
  );

  const [criterionName, setCriterionName] = useState("");
  const [criterionWeight, setCriterionWeight] = useState("10");
  const [evidenceTitle, setEvidenceTitle] = useState("");
  const [evidenceType, setEvidenceType] = useState("Audit Report");
  const [evidenceStatus, setEvidenceStatus] = useState("Pending");
  const [mitigationTitle, setMitigationTitle] = useState("");
  const [mitigationOwner, setMitigationOwner] = useState("");
  const [mitigationDueDate, setMitigationDueDate] = useState("");
  const [reviewer, setReviewer] = useState("");
  const [reviewNotes, setReviewNotes] = useState("");
  const [message, setMessage] = useState("");

  const selected = vendors.find((vendor) => vendor.id === selectedId);
  const scores = scoresByVendor[selectedId] || {};
  const evidence = evidenceByVendor[selectedId] || [];
  const mitigations = mitigationsByVendor[selectedId] || [];
  const reviews = reviewsByVendor[selectedId] || [];

  const totalWeight = useMemo(
    () =>
      criteria.reduce(
        (sum, criterion) => sum + Number(criterion.weight || 0),
        0,
      ),
    [criteria],
  );

  const currentScore = scoreVendor(scores, criteria);
  const currentRisk = riskLevel(currentScore);
  const verifiedEvidence = evidence.filter(
    (item) => item.status === "Verified",
  ).length;
  const openMitigations = mitigations.filter(
    (item) => item.status !== "Completed",
  ).length;

  function updateScore(criterionId, value) {
    setScoresByVendor((previous) => ({
      ...previous,
      [selectedId]: { ...previous[selectedId], [criterionId]: value },
    }));
    setMessage("");
  }

  function updateCriterionWeight(criterionId, value) {
    setCriteria((previous) =>
      previous.map((criterion) =>
        criterion.id === criterionId
          ? { ...criterion, weight: value }
          : criterion,
      ),
    );
    setMessage("");
  }

  function addCriterion(event) {
    event.preventDefault();
    const name = criterionName.trim();
    const weight = Number(criterionWeight);

    if (!name || !Number.isFinite(weight) || weight <= 0) {
      setMessage("Enter a criterion name and a positive weight.");
      return;
    }
    if (
      criteria.some((item) => item.name.toLowerCase() === name.toLowerCase())
    ) {
      setMessage("A criterion with this name already exists.");
      return;
    }

    const id = `custom-${makeId("criterion")}`;
    setCriteria((previous) => [...previous, { id, name, weight }]);
    setCriterionName("");
    setCriterionWeight("10");
    setMessage("Criterion added. Adjust weights so the total equals 100.");
  }

  function saveAssessment() {
    if (Math.abs(totalWeight - 100) > 0.001) {
      setMessage(
        "Assessment cannot be saved: criterion weights must total 100.",
      );
      return;
    }

    const missing = criteria.filter((criterion) => {
      const value = Number(scores[criterion.id]);
      return !Number.isFinite(value) || value < 1 || value > 5;
    });

    if (missing.length) {
      setMessage(
        "Assessment cannot be saved: score every criterion from 1 to 5.",
      );
      return;
    }

    const nextScore = scoreVendor(scores, criteria);
    setSavedScores((previous) => ({ ...previous, [selectedId]: nextScore }));
    setVendors((previous) =>
      previous.map((vendor) =>
        vendor.id === selectedId
          ? { ...vendor, scores, lastReview: today() }
          : vendor,
      ),
    );
    setMessage("Assessment saved successfully.");
  }

  function addEvidence(event) {
    event.preventDefault();
    if (!evidenceTitle.trim() || !evidenceType || !evidenceStatus) {
      setMessage("Complete all evidence fields before adding a record.");
      return;
    }

    const record = {
      id: makeId("evidence"),
      title: evidenceTitle.trim(),
      type: evidenceType,
      date: today(),
      status: evidenceStatus,
    };

    setEvidenceByVendor((previous) => ({
      ...previous,
      [selectedId]: [record, ...(previous[selectedId] || [])],
    }));
    setEvidenceTitle("");
    setEvidenceStatus("Pending");
    setMessage("Evidence record added.");
  }

  function addMitigation(event) {
    event.preventDefault();
    if (
      !mitigationTitle.trim() ||
      !mitigationOwner.trim() ||
      !mitigationDueDate
    ) {
      setMessage("Enter a mitigation title, owner, and due date.");
      return;
    }

    const record = {
      id: makeId("mitigation"),
      title: mitigationTitle.trim(),
      owner: mitigationOwner.trim(),
      dueDate: mitigationDueDate,
      status: "Open",
    };

    setMitigationsByVendor((previous) => ({
      ...previous,
      [selectedId]: [record, ...(previous[selectedId] || [])],
    }));
    setMitigationTitle("");
    setMitigationOwner("");
    setMitigationDueDate("");
    setMessage("Mitigation action added.");
  }

  function updateMitigationStatus(actionId, status) {
    setMitigationsByVendor((previous) => ({
      ...previous,
      [selectedId]: (previous[selectedId] || []).map((item) =>
        item.id === actionId ? { ...item, status } : item,
      ),
    }));
  }

  function addReview(event) {
    event.preventDefault();
    if (!reviewer.trim() || !reviewNotes.trim()) {
      setMessage("Enter a reviewer name and review notes.");
      return;
    }

    const record = {
      id: makeId("review"),
      date: today(),
      reviewer: reviewer.trim(),
      score: currentScore,
      notes: reviewNotes.trim(),
    };

    setReviewsByVendor((previous) => ({
      ...previous,
      [selectedId]: [record, ...(previous[selectedId] || [])],
    }));
    setVendors((previous) =>
      previous.map((vendor) =>
        vendor.id === selectedId ? { ...vendor, lastReview: today() } : vendor,
      ),
    );
    setReviewer("");
    setReviewNotes("");
    setMessage("Review added to history.");
  }

  return (
    <main style={styles.page} data-testid="vendor-risk-workspace">
      <div style={styles.shell}>
        <header style={styles.header}>
          <div>
            <div style={styles.eyebrow}>Third-party governance</div>
            <h1 style={styles.title}>Vendor Risk Assessment</h1>
            <p style={styles.subtitle}>
              Assess exposure, validate evidence, and track remediation.
            </p>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={styles.muted}>Assessment portfolio</div>
            <strong>{vendors.length} vendors tracked</strong>
          </div>
        </header>

        <div style={styles.layout}>
          <aside style={styles.panel} data-testid="vendor-list">
            <h2 style={styles.panelTitle}>Vendor portfolio</h2>
            <p style={styles.muted}>
              Select a vendor to inspect its assessment.
            </p>
            <div style={{ display: "grid", gap: 9 }}>
              {vendors.map((vendor) => {
                const score = savedScores[vendor.id] ?? 0;
                const level = riskLevel(score);
                const active = vendor.id === selectedId;

                return (
                  <button
                    key={vendor.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(vendor.id);
                      setMessage("");
                    }}
                    aria-pressed={active}
                    style={{
                      textAlign: "left",
                      border: active
                        ? "1px solid #7186bd"
                        : "1px solid #e6e9f0",
                      background: active ? "#f0f3fb" : "#fff",
                      borderRadius: 9,
                      padding: 12,
                      cursor: "pointer",
                    }}
                  >
                    <strong style={{ display: "block", color: "#172033" }}>
                      {vendor.name}
                    </strong>
                    <span
                      style={{
                        ...styles.muted,
                        display: "block",
                        margin: "5px 0 8px",
                      }}
                    >
                      {vendor.category}
                    </span>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                      }}
                    >
                      <strong style={{ fontSize: 13 }}>{score}/100</strong>
                      <Badge color={riskColor(level)}>{level} risk</Badge>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          <div>
            <section style={styles.panel} data-testid="vendor-detail">
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 16,
                  flexWrap: "wrap",
                }}
              >
                <div>
                  <div style={styles.eyebrow}>Selected vendor</div>
                  <h2 style={{ margin: "5px 0", fontSize: 22 }}>
                    {selected.name}
                  </h2>
                  <p style={styles.muted}>
                    {selected.category} · Assessment owner: {selected.owner}
                  </p>
                </div>
                <div>
                  <Badge color={riskColor(currentRisk)}>
                    {currentRisk} risk
                  </Badge>
                  <p style={styles.muted}>Last review: {selected.lastReview}</p>
                </div>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
                  gap: 10,
                  marginTop: 18,
                }}
              >
                <div style={styles.metric}>
                  <span style={styles.muted}>Current assessment</span>
                  <div style={styles.metricValue} data-testid="risk-score">
                    {currentScore}
                    <span style={{ fontSize: 13, color: "#667085" }}>/100</span>
                  </div>
                </div>
                <div style={styles.metric}>
                  <span style={styles.muted}>Risk classification</span>
                  <div
                    style={{
                      ...styles.metricValue,
                      color: riskColor(currentRisk),
                    }}
                    data-testid="risk-level"
                  >
                    {currentRisk}
                  </div>
                </div>
                <div style={styles.metric}>
                  <span style={styles.muted}>Verified evidence</span>
                  <div style={styles.metricValue}>
                    {verifiedEvidence}/{evidence.length}
                  </div>
                </div>
                <div style={styles.metric}>
                  <span style={styles.muted}>Open mitigations</span>
                  <div style={styles.metricValue}>{openMitigations}</div>
                </div>
              </div>
            </section>

            {message && (
              <div
                role="status"
                style={
                  message.includes("successfully") || message.includes("added")
                    ? styles.success
                    : styles.error
                }
              >
                {message}
              </div>
            )}

            <Section
              title="Risk assessment criteria"
              action={
                <Badge
                  color={
                    Math.abs(totalWeight - 100) < 0.001 ? "#168052" : "#b42332"
                  }
                >
                  Total weight: {totalWeight}%
                </Badge>
              }
            >
              <div data-testid="criteria-panel">
                <p style={styles.muted}>
                  Score each control from 1 (weak) to 5 (strong). Higher
                  weighted scores indicate lower risk.
                </p>
                <div style={{ overflowX: "auto" }}>
                  <table style={styles.table}>
                    <thead>
                      <tr>
                        <th style={styles.th}>Criterion</th>
                        <th style={styles.th}>Weight (%)</th>
                        <th style={styles.th}>Vendor score</th>
                        <th style={styles.th}>Contribution</th>
                      </tr>
                    </thead>
                    <tbody>
                      {criteria.map((criterion) => (
                        <tr key={criterion.id}>
                          <td style={styles.td}>
                            <strong>{criterion.name}</strong>
                          </td>
                          <td style={styles.td}>
                            <input
                              aria-label={`${criterion.name} weight`}
                              data-testid={`criterion-weight-${criterion.id}`}
                              type="number"
                              min="1"
                              value={criterion.weight}
                              onChange={(event) =>
                                updateCriterionWeight(
                                  criterion.id,
                                  event.target.value,
                                )
                              }
                              style={{ ...styles.input, width: 88 }}
                            />
                          </td>
                          <td style={styles.td}>
                            <select
                              aria-label={`${criterion.name} score`}
                              data-testid={`criterion-score-${criterion.id}`}
                              value={scores[criterion.id] ?? ""}
                              onChange={(event) =>
                                updateScore(
                                  criterion.id,
                                  event.target.value === ""
                                    ? ""
                                    : Number(event.target.value),
                                )
                              }
                              style={{ ...styles.input, width: 110 }}
                            >
                              <option value="">Unscored</option>
                              {[1, 2, 3, 4, 5].map((value) => (
                                <option key={value} value={value}>
                                  {value} / 5
                                </option>
                              ))}
                            </select>
                          </td>
                          <td style={styles.td}>
                            {scores[criterion.id]
                              ? `${((Number(scores[criterion.id]) / 5) * Number(criterion.weight || 0)).toFixed(1)} pts`
                              : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <form
                  onSubmit={addCriterion}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "minmax(160px, 1fr) 110px auto",
                    gap: 9,
                    alignItems: "end",
                    marginTop: 16,
                  }}
                >
                  <label style={styles.field}>
                    New criterion
                    <input
                      value={criterionName}
                      onChange={(event) => setCriterionName(event.target.value)}
                      placeholder="e.g. Access Management"
                      style={styles.input}
                    />
                  </label>
                  <label style={styles.field}>
                    Weight (%)
                    <input
                      type="number"
                      min="1"
                      value={criterionWeight}
                      onChange={(event) =>
                        setCriterionWeight(event.target.value)
                      }
                      style={styles.input}
                    />
                  </label>
                  <button
                    type="submit"
                    style={styles.secondary}
                    data-testid="add-criterion"
                  >
                    Add criterion
                  </button>
                </form>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 12,
                    flexWrap: "wrap",
                    marginTop: 16,
                  }}
                >
                  <span style={styles.muted}>
                    All criteria must be scored and weights must total 100%.
                  </span>
                  <button
                    type="button"
                    onClick={saveAssessment}
                    style={styles.button}
                    data-testid="save-assessment"
                  >
                    Save assessment
                  </button>
                </div>
              </div>
            </Section>

            <Section title="Evidence register">
              <div data-testid="evidence-panel">
                <div style={{ overflowX: "auto" }}>
                  <table style={styles.table}>
                    <thead>
                      <tr>
                        <th style={styles.th}>Evidence</th>
                        <th style={styles.th}>Type</th>
                        <th style={styles.th}>Date</th>
                        <th style={styles.th}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {evidence.map((item) => (
                        <tr key={item.id}>
                          <td style={styles.td}>
                            <strong>{item.title}</strong>
                          </td>
                          <td style={styles.td}>{item.type}</td>
                          <td style={styles.td}>{item.date}</td>
                          <td style={styles.td}>
                            <Badge
                              color={
                                item.status === "Verified"
                                  ? "#168052"
                                  : item.status === "Rejected"
                                    ? "#b42332"
                                    : "#a66a0b"
                              }
                            >
                              {item.status}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                      {!evidence.length && (
                        <tr>
                          <td style={styles.td} colSpan="4">
                            No evidence recorded.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <form
                  onSubmit={addEvidence}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "2fr 1fr 1fr auto",
                    gap: 9,
                    alignItems: "end",
                    marginTop: 16,
                  }}
                >
                  <label style={styles.field}>
                    Evidence title
                    <input
                      data-testid="evidence-title"
                      value={evidenceTitle}
                      onChange={(event) => setEvidenceTitle(event.target.value)}
                      placeholder="Evidence document name"
                      style={styles.input}
                    />
                  </label>
                  <label style={styles.field}>
                    Type
                    <select
                      data-testid="evidence-type"
                      value={evidenceType}
                      onChange={(event) => setEvidenceType(event.target.value)}
                      style={styles.input}
                    >
                      {[
                        "Audit Report",
                        "Security Report",
                        "Policy",
                        "Certificate",
                        "Assessment",
                        "Other",
                      ].map((type) => (
                        <option key={type}>{type}</option>
                      ))}
                    </select>
                  </label>
                  <label style={styles.field}>
                    Status
                    <select
                      data-testid="evidence-status"
                      value={evidenceStatus}
                      onChange={(event) =>
                        setEvidenceStatus(event.target.value)
                      }
                      style={styles.input}
                    >
                      {["Pending", "Verified", "Rejected"].map((status) => (
                        <option key={status}>{status}</option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="submit"
                    style={styles.secondary}
                    data-testid="add-evidence"
                  >
                    Add evidence
                  </button>
                </form>
              </div>
            </Section>

            <Section title="Mitigation actions">
              <div data-testid="mitigation-panel">
                <div style={{ display: "grid", gap: 9 }}>
                  {mitigations.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        display: "grid",
                        gridTemplateColumns:
                          "minmax(150px, 1fr) 120px 120px 145px",
                        gap: 12,
                        alignItems: "center",
                        padding: 12,
                        border: "1px solid #edf0f5",
                        borderRadius: 8,
                      }}
                    >
                      <div>
                        <strong style={{ fontSize: 13 }}>{item.title}</strong>
                        <div style={styles.muted}>Owner: {item.owner}</div>
                      </div>
                      <span style={styles.muted}>Due {item.dueDate}</span>
                      <Badge
                        color={
                          item.status === "Completed" ? "#168052" : "#a66a0b"
                        }
                      >
                        {item.status}
                      </Badge>
                      <select
                        aria-label={`${item.title} status`}
                        data-testid={`mitigation-status-${item.id}`}
                        value={item.status}
                        onChange={(event) =>
                          updateMitigationStatus(item.id, event.target.value)
                        }
                        style={styles.input}
                      >
                        {["Open", "In Progress", "Completed"].map((status) => (
                          <option key={status}>{status}</option>
                        ))}
                      </select>
                    </div>
                  ))}
                  {!mitigations.length && (
                    <p style={styles.muted}>No mitigation actions recorded.</p>
                  )}
                </div>

                <form
                  onSubmit={addMitigation}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "2fr 1fr 1fr auto",
                    gap: 9,
                    alignItems: "end",
                    marginTop: 16,
                  }}
                >
                  <label style={styles.field}>
                    Action
                    <input
                      data-testid="mitigation-title"
                      value={mitigationTitle}
                      onChange={(event) =>
                        setMitigationTitle(event.target.value)
                      }
                      placeholder="Describe mitigation action"
                      style={styles.input}
                    />
                  </label>
                  <label style={styles.field}>
                    Owner
                    <input
                      data-testid="mitigation-owner"
                      value={mitigationOwner}
                      onChange={(event) =>
                        setMitigationOwner(event.target.value)
                      }
                      placeholder="Responsible owner"
                      style={styles.input}
                    />
                  </label>
                  <label style={styles.field}>
                    Due date
                    <input
                      data-testid="mitigation-due-date"
                      type="date"
                      value={mitigationDueDate}
                      onChange={(event) =>
                        setMitigationDueDate(event.target.value)
                      }
                      style={styles.input}
                    />
                  </label>
                  <button
                    type="submit"
                    style={styles.secondary}
                    data-testid="add-mitigation"
                  >
                    Add action
                  </button>
                </form>
              </div>
            </Section>

            <Section title="Review history">
              <div data-testid="review-history">
                <div style={{ display: "grid", gap: 10 }}>
                  {[...reviews]
                    .sort((a, b) => b.date.localeCompare(a.date))
                    .map((review) => (
                      <article
                        key={review.id}
                        style={{
                          borderLeft: "3px solid #7186bd",
                          background: "#fafbfe",
                          padding: "11px 14px",
                          borderRadius: "0 8px 8px 0",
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
                          <strong>{review.reviewer}</strong>
                          <span style={styles.muted}>{review.date}</span>
                        </div>
                        <p style={{ margin: "7px 0", fontSize: 13 }}>
                          {review.notes}
                        </p>
                        <span style={styles.muted}>
                          Recorded assessment score:{" "}
                        </span>
                        <strong>{review.score}/100</strong>
                      </article>
                    ))}
                  {!reviews.length && (
                    <p style={styles.muted}>No reviews recorded.</p>
                  )}
                </div>

                <form
                  onSubmit={addReview}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 2fr auto",
                    gap: 9,
                    alignItems: "end",
                    marginTop: 16,
                  }}
                >
                  <label style={styles.field}>
                    Reviewer
                    <input
                      data-testid="reviewer-name"
                      value={reviewer}
                      onChange={(event) => setReviewer(event.target.value)}
                      placeholder="Reviewer name"
                      style={styles.input}
                    />
                  </label>
                  <label style={styles.field}>
                    Review notes
                    <input
                      data-testid="review-notes"
                      value={reviewNotes}
                      onChange={(event) => setReviewNotes(event.target.value)}
                      placeholder="Record review findings"
                      style={styles.input}
                    />
                  </label>
                  <button
                    type="submit"
                    style={styles.secondary}
                    data-testid="add-review"
                  >
                    Add review
                  </button>
                </form>
              </div>
            </Section>
          </div>
        </div>
      </div>
    </main>
  );
}

export { scoreVendor, riskLevel };
