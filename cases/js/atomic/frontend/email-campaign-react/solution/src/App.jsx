import React, { useMemo, useRef, useState } from "react";

const SEGMENTS = [
  { id: "all", label: "All subscribers", count: 12000 },
  { id: "active", label: "Active customers", count: 6800 },
  { id: "new", label: "New subscribers", count: 2100 },
  { id: "inactive", label: "Inactive customers", count: 3100 },
];

const FIELDS = [
  { value: "status", label: "Subscription status" },
  { value: "country", label: "Country" },
  { value: "purchases", label: "Purchase count" },
  { value: "engagement", label: "Engagement score" },
];

const OPERATORS = [
  { value: "equals", label: "equals" },
  { value: "notEquals", label: "does not equal" },
  { value: "greater", label: "is greater than" },
  { value: "less", label: "is less than" },
  { value: "contains", label: "contains" },
];

const INITIAL_TEMPLATE = {
  name: "Spring product update",
  subject: "What's new this season",
  preheader: "Discover the latest updates from our team.",
  body: "Hello {{firstName}},\n\nWe have exciting updates to share with you.\n\nExplore what's new and let us know what you think.\n\nBest,\nThe Team",
};

const INITIAL_CONDITION = () => ({
  id: `condition-${Math.random().toString(36).slice(2, 9)}`,
  field: "status",
  operator: "equals",
  value: "active",
});

const INITIAL_GROUP = () => ({
  id: `group-${Math.random().toString(36).slice(2, 9)}`,
  conditions: [INITIAL_CONDITION()],
});

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f3f5f9",
    color: "#182230",
    fontFamily: "Inter, system-ui, sans-serif",
    padding: "28px 18px",
  },
  container: { maxWidth: 1180, margin: "0 auto" },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 14,
    marginBottom: 24,
  },
  eyebrow: {
    color: "#667085",
    fontSize: 12,
    fontWeight: 700,
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  title: { fontSize: 28, margin: "5px 0", letterSpacing: "-.7px" },
  subtitle: { color: "#667085", margin: 0, fontSize: 14 },
  button: {
    border: "1px solid #d0d5dd",
    background: "#fff",
    color: "#344054",
    borderRadius: 8,
    padding: "9px 13px",
    fontSize: 13,
    fontWeight: 600,
    cursor: "pointer",
  },
  primary: {
    border: "1px solid #3157c8",
    background: "#3157c8",
    color: "#fff",
    borderRadius: 8,
    padding: "10px 15px",
    fontSize: 13,
    fontWeight: 700,
    cursor: "pointer",
  },
  card: {
    background: "#fff",
    border: "1px solid #e1e6ee",
    borderRadius: 12,
    padding: 20,
    marginBottom: 18,
    boxShadow: "0 2px 8px rgba(16,24,40,.025)",
  },
  sectionTitle: { margin: 0, fontSize: 17, fontWeight: 750 },
  sectionDescription: {
    color: "#667085",
    fontSize: 13,
    margin: "5px 0 17px",
  },
  label: {
    display: "block",
    color: "#344054",
    fontSize: 12,
    fontWeight: 650,
    marginBottom: 6,
  },
  input: {
    width: "100%",
    minWidth: 0,
    padding: "10px 11px",
    border: "1px solid #d0d5dd",
    borderRadius: 7,
    background: "#fff",
    color: "#182230",
    font: "inherit",
    fontSize: 13,
  },
  muted: { color: "#667085", fontSize: 12 },
  ruleGroup: {
    border: "1px solid #e4e8ef",
    borderRadius: 9,
    padding: 13,
    marginTop: 10,
    background: "#fafbfc",
  },
  ruleRow: {
    display: "grid",
    gridTemplateColumns: "1.1fr 1.2fr 1fr auto",
    gap: 8,
    alignItems: "end",
    marginTop: 9,
  },
  badge: {
    display: "inline-flex",
    alignItems: "center",
    borderRadius: 20,
    padding: "5px 9px",
    background: "#eef2ff",
    color: "#344db0",
    fontSize: 11,
    fontWeight: 700,
  },
};

function estimateCondition(condition) {
  const value = String(condition.value).trim().toLowerCase();
  if (!value) return 1;

  const factors = {
    status: { active: 0.62, inactive: 0.24, unsubscribed: 0.04 },
    country: { us: 0.35, uk: 0.16, canada: 0.12, india: 0.18 },
    purchases: {},
    engagement: {},
  };

  let factor = factors[condition.field]?.[value];

  if (factor === undefined) {
    if (condition.field === "purchases") {
      const number = Number(value);
      factor = Number.isFinite(number)
        ? condition.operator === "greater"
          ? Math.max(0.08, 0.55 - number * 0.035)
          : condition.operator === "less"
            ? Math.min(0.9, 0.25 + number * 0.04)
            : 0.42
        : 0.5;
    } else if (condition.field === "engagement") {
      const number = Number(value);
      factor = Number.isFinite(number)
        ? Math.max(0.08, Math.min(0.9, number / 100))
        : 0.5;
    } else {
      factor = 0.5;
    }
  }

  if (condition.operator === "notEquals") factor = 1 - factor;
  if (condition.operator === "greater") factor = Math.max(0.05, factor * 0.65);
  if (condition.operator === "less") factor = Math.min(0.95, factor * 1.2);
  if (condition.operator === "contains") factor = Math.min(0.9, factor * 0.8);

  return Math.max(0, Math.min(1, factor));
}

function estimateAudience(segmentCount, inclusionGroups, exclusionGroups) {
  let included = segmentCount;

  if (inclusionGroups.length > 0) {
    const groupFactors = inclusionGroups.map((group) =>
      group.conditions.reduce(
        (factor, condition) => factor * estimateCondition(condition),
        1,
      ),
    );
    const combined =
      1 -
      groupFactors.reduce((remaining, factor) => remaining * (1 - factor), 1);
    included *= combined;
  }

  const excluded = exclusionGroups.reduce((factor, group) => {
    const groupFactor = group.conditions.reduce(
      (value, condition) => value * estimateCondition(condition),
      1,
    );
    return factor * (1 - groupFactor);
  }, 1);

  return Math.max(0, Math.round(included * excluded));
}

function RuleBuilder({ title, description, testId, groups, setGroups, mode }) {
  const updateCondition = (groupId, conditionId, key, value) => {
    setGroups((current) =>
      current.map((group) =>
        group.id === groupId
          ? {
              ...group,
              conditions: group.conditions.map((condition) =>
                condition.id === conditionId
                  ? { ...condition, [key]: value }
                  : condition,
              ),
            }
          : group,
      ),
    );
  };

  const addGroup = () => {
    setGroups((current) => [...current, INITIAL_GROUP()]);
  };

  const addCondition = (groupId) => {
    setGroups((current) =>
      current.map((group) =>
        group.id === groupId
          ? { ...group, conditions: [...group.conditions, INITIAL_CONDITION()] }
          : group,
      ),
    );
  };

  const removeGroup = (groupId) => {
    setGroups((current) => current.filter((group) => group.id !== groupId));
  };

  const removeCondition = (groupId, conditionId) => {
    setGroups((current) =>
      current.map((group) =>
        group.id === groupId
          ? {
              ...group,
              conditions: group.conditions.filter(
                (condition) => condition.id !== conditionId,
              ),
            }
          : group,
      ),
    );
  };

  return (
    <section data-testid={testId} style={{ marginTop: 18 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 10,
          flexWrap: "wrap",
        }}
      >
        <div>
          <strong style={{ fontSize: 13 }}>{title}</strong>
          <p style={{ ...styles.muted, margin: "4px 0 0" }}>{description}</p>
        </div>
        <button type="button" style={styles.button} onClick={addGroup}>
          + Add rule group
        </button>
      </div>

      {groups.length === 0 ? (
        <p style={{ ...styles.muted, padding: "12px 0" }}>
          No {mode} rules.{" "}
          {mode === "include"
            ? "All segment members qualify."
            : "No recipients are excluded."}
        </p>
      ) : (
        groups.map((group, groupIndex) => (
          <div key={group.id} style={styles.ruleGroup}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 8,
              }}
            >
              <strong style={{ fontSize: 12 }}>
                Group {groupIndex + 1}
                <span style={{ ...styles.muted, fontWeight: 400 }}>
                  {" "}
                  · Match all conditions
                </span>
              </strong>
              <button
                type="button"
                style={{ ...styles.button, padding: "5px 8px" }}
                aria-label={`Remove ${title.toLowerCase()} group ${groupIndex + 1}`}
                onClick={() => removeGroup(group.id)}
              >
                Remove group
              </button>
            </div>

            {group.conditions.map((condition, conditionIndex) => (
              <div key={condition.id}>
                {conditionIndex > 0 && (
                  <div style={{ ...styles.muted, marginTop: 9 }}>AND</div>
                )}
                <div className="rule-row" style={styles.ruleRow}>
                  <div>
                    <label
                      style={styles.label}
                      htmlFor={`${condition.id}-field`}
                    >
                      Field
                    </label>
                    <select
                      id={`${condition.id}-field`}
                      aria-label={`${title} group ${groupIndex + 1} condition ${conditionIndex + 1} field`}
                      style={styles.input}
                      value={condition.field}
                      onChange={(event) =>
                        updateCondition(
                          group.id,
                          condition.id,
                          "field",
                          event.target.value,
                        )
                      }
                    >
                      {FIELDS.map((field) => (
                        <option key={field.value} value={field.value}>
                          {field.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      style={styles.label}
                      htmlFor={`${condition.id}-operator`}
                    >
                      Operator
                    </label>
                    <select
                      id={`${condition.id}-operator`}
                      aria-label={`${title} group ${groupIndex + 1} condition ${conditionIndex + 1} operator`}
                      style={styles.input}
                      value={condition.operator}
                      onChange={(event) =>
                        updateCondition(
                          group.id,
                          condition.id,
                          "operator",
                          event.target.value,
                        )
                      }
                    >
                      {OPERATORS.map((operator) => (
                        <option key={operator.value} value={operator.value}>
                          {operator.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      style={styles.label}
                      htmlFor={`${condition.id}-value`}
                    >
                      Value
                    </label>
                    <input
                      id={`${condition.id}-value`}
                      aria-label={`${title} group ${groupIndex + 1} condition ${conditionIndex + 1} value`}
                      style={styles.input}
                      value={condition.value}
                      onChange={(event) =>
                        updateCondition(
                          group.id,
                          condition.id,
                          "value",
                          event.target.value,
                        )
                      }
                    />
                  </div>
                  <button
                    type="button"
                    style={{ ...styles.button, padding: "9px 10px" }}
                    aria-label={`Remove condition ${conditionIndex + 1} from ${title.toLowerCase()} group ${groupIndex + 1}`}
                    onClick={() => removeCondition(group.id, condition.id)}
                  >
                    ×
                  </button>
                </div>
              </div>
            ))}

            <button
              type="button"
              style={{ ...styles.button, marginTop: 10 }}
              onClick={() => addCondition(group.id)}
            >
              + Add condition
            </button>
          </div>
        ))
      )}
    </section>
  );
}

export function App() {
  const [segmentId, setSegmentId] = useState("all");
  const [inclusionGroups, setInclusionGroups] = useState([]);
  const [exclusionGroups, setExclusionGroups] = useState([]);
  const [template, setTemplate] = useState(INITIAL_TEMPLATE);
  const [previewMode, setPreviewMode] = useState(true);
  const [scheduleAt, setScheduleAt] = useState("");
  const [status, setStatus] = useState("Draft");
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("editor");
  const [scheduledLabel, setScheduledLabel] = useState("");
  const scheduleInputRef = useRef(null);

  const selectedSegment = SEGMENTS.find((segment) => segment.id === segmentId);
  const recipientEstimate = useMemo(
    () =>
      estimateAudience(selectedSegment.count, inclusionGroups, exclusionGroups),
    [selectedSegment.count, inclusionGroups, exclusionGroups],
  );

  const report = useMemo(() => {
    if (status !== "Sent") {
      return {
        recipients: 0,
        delivered: 0,
        opens: 0,
        clicks: 0,
        deliveryRate: "—",
      };
    }

    const delivered = recipientEstimate;
    const opens = Math.round(delivered * 0.42);
    const clicks = Math.round(delivered * 0.16);

    return {
      recipients: recipientEstimate,
      delivered,
      opens,
      clicks,
      deliveryRate: recipientEstimate
        ? `${((delivered / recipientEstimate) * 100).toFixed(1)}%`
        : "0.0%",
    };
  }, [status, recipientEstimate]);

  const updateTemplate = (key, value) => {
    setTemplate((current) => ({ ...current, [key]: value }));
    setError("");
  };

  const validateCampaign = () => {
    if (!template.name.trim()) return "Enter a campaign name.";
    if (!template.subject.trim()) return "Enter an email subject.";
    if (!template.body.trim()) return "Enter an email body.";
    if (recipientEstimate <= 0)
      return "Your audience has no eligible recipients.";
    return "";
  };

  const sendNow = () => {
    const validationError = validateCampaign();
    if (validationError) {
      setError(validationError);
      return;
    }
    setError("");
    setStatus("Sending");
  };

  const completeDelivery = () => {
    if (status === "Sending") setStatus("Sent");
  };

  const scheduleCampaign = () => {
    const validationError = validateCampaign();
    if (validationError) {
      setError(validationError);
      return;
    }

    if (!scheduleAt) {
      setError("Choose a date and time for this campaign.");
      scheduleInputRef.current?.focus();
      return;
    }

    const scheduledDate = new Date(scheduleAt);
    if (Number.isNaN(scheduledDate.getTime()) || scheduledDate <= new Date()) {
      setError("The scheduled date and time must be in the future.");
      scheduleInputRef.current?.focus();
      return;
    }

    setError("");
    setScheduledLabel(scheduledDate.toLocaleString());
    setStatus("Scheduled");
  };

  const cancelSchedule = () => {
    setStatus("Draft");
    setScheduledLabel("");
  };

  const resetTemplate = () => {
    setTemplate(INITIAL_TEMPLATE);
    setError("");
  };

  const statusColor = {
    Draft: "#667085",
    Scheduled: "#9a6700",
    Sending: "#2459b5",
    Sent: "#067647",
  }[status];

  return (
    <main style={styles.page}>
      <style>{`
        * { box-sizing: border-box; }
        button:focus-visible, input:focus-visible, select:focus-visible, textarea:focus-visible {
          outline: 3px solid #9bb8ff;
          outline-offset: 2px;
        }
        button:disabled { opacity: .5; cursor: not-allowed; }
        @media (max-width: 720px) {
          .campaign-grid { grid-template-columns: 1fr !important; }
          .rule-row { grid-template-columns: 1fr 1fr !important; }
          .campaign-header-actions { width: 100%; }
        }
      `}</style>

      <div data-testid="email-campaign-manager" style={styles.container}>
        <header style={styles.header}>
          <div>
            <div style={styles.eyebrow}>Marketing workspace</div>
            <h1 style={styles.title}>Email campaigns</h1>
            <p style={styles.subtitle}>
              Build an audience, craft your message, and manage delivery.
            </p>
          </div>
          <div
            className="campaign-header-actions"
            style={{ display: "flex", gap: 8 }}
          >
            <span
              data-testid="campaign-status"
              style={{
                ...styles.badge,
                background: `${statusColor}15`,
                color: statusColor,
                alignSelf: "center",
              }}
              aria-live="polite"
            >
              {status}
            </span>
            {status === "Sending" && (
              <button
                type="button"
                style={styles.primary}
                onClick={completeDelivery}
              >
                Complete delivery
              </button>
            )}
            {status === "Scheduled" && (
              <button
                type="button"
                style={styles.button}
                onClick={cancelSchedule}
              >
                Cancel schedule
              </button>
            )}
          </div>
        </header>

        <div
          className="campaign-grid"
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(0, 1.35fr) minmax(280px, .65fr)",
            gap: 18,
            alignItems: "start",
          }}
        >
          <div>
            <section data-testid="audience-builder" style={styles.card}>
              <div style={styles.eyebrow}>01 · Audience</div>
              <h2 style={{ ...styles.sectionTitle, marginTop: 5 }}>
                Who should receive this campaign?
              </h2>
              <p style={styles.sectionDescription}>
                Select a starting segment, then refine it with inclusion and
                exclusion rules.
              </p>

              <label style={styles.label} htmlFor="audience-segment">
                Starting audience
              </label>
              <select
                id="audience-segment"
                data-testid="audience-segment"
                style={styles.input}
                value={segmentId}
                onChange={(event) => setSegmentId(event.target.value)}
              >
                {SEGMENTS.map((segment) => (
                  <option key={segment.id} value={segment.id}>
                    {segment.label} ({segment.count.toLocaleString()})
                  </option>
                ))}
              </select>

              <RuleBuilder
                title="Include recipients"
                description="A recipient must match at least one inclusion group. Conditions within a group use AND."
                testId="inclusion-rules"
                groups={inclusionGroups}
                setGroups={setInclusionGroups}
                mode="include"
              />

              <div
                style={{ borderTop: "1px solid #edf0f4", margin: "20px 0" }}
              />

              <RuleBuilder
                title="Exclude recipients"
                description="Recipients matching an exclusion group are removed from the audience."
                testId="exclusion-rules"
                groups={exclusionGroups}
                setGroups={setExclusionGroups}
                mode="exclude"
              />

              <div
                data-testid="recipient-estimate"
                aria-live="polite"
                style={{
                  marginTop: 20,
                  padding: 16,
                  background: "#f0f4ff",
                  border: "1px solid #dbe5ff",
                  borderRadius: 10,
                }}
              >
                <div style={{ ...styles.muted, color: "#40568e" }}>
                  Estimated eligible recipients
                </div>
                <div
                  style={{ fontSize: 29, fontWeight: 800, color: "#2448a5" }}
                >
                  {recipientEstimate.toLocaleString()}
                </div>
                <div style={{ ...styles.muted, color: "#40568e" }}>
                  Based on {selectedSegment.label.toLowerCase()} and current
                  rules
                </div>
              </div>
            </section>

            <section data-testid="template-editor" style={styles.card}>
              <div style={styles.eyebrow}>02 · Content</div>
              <h2 style={{ ...styles.sectionTitle, marginTop: 5 }}>
                Design your email
              </h2>
              <p style={styles.sectionDescription}>
                Edit the message and review the preview before delivery.
              </p>

              <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
                <button
                  type="button"
                  style={
                    activeTab === "editor" ? styles.primary : styles.button
                  }
                  aria-pressed={activeTab === "editor"}
                  onClick={() => setActiveTab("editor")}
                >
                  Editor
                </button>
                <button
                  type="button"
                  style={
                    activeTab === "preview" ? styles.primary : styles.button
                  }
                  aria-pressed={activeTab === "preview"}
                  onClick={() => setActiveTab("preview")}
                >
                  Preview
                </button>
                <button
                  type="button"
                  style={{ ...styles.button, marginLeft: "auto" }}
                  onClick={resetTemplate}
                >
                  Reset template
                </button>
              </div>

              {activeTab === "editor" ? (
                <div style={{ display: "grid", gap: 13 }}>
                  <div>
                    <label style={styles.label} htmlFor="campaign-name">
                      Campaign name
                    </label>
                    <input
                      id="campaign-name"
                      data-testid="campaign-name"
                      style={styles.input}
                      value={template.name}
                      onChange={(event) =>
                        updateTemplate("name", event.target.value)
                      }
                    />
                  </div>
                  <div>
                    <label style={styles.label} htmlFor="email-subject">
                      Email subject
                    </label>
                    <input
                      id="email-subject"
                      data-testid="email-subject"
                      style={styles.input}
                      value={template.subject}
                      onChange={(event) =>
                        updateTemplate("subject", event.target.value)
                      }
                    />
                  </div>
                  <div>
                    <label style={styles.label} htmlFor="email-preheader">
                      Preheader
                    </label>
                    <input
                      id="email-preheader"
                      data-testid="email-preheader"
                      style={styles.input}
                      value={template.preheader}
                      onChange={(event) =>
                        updateTemplate("preheader", event.target.value)
                      }
                    />
                  </div>
                  <div>
                    <label style={styles.label} htmlFor="email-body">
                      Email body
                    </label>
                    <textarea
                      id="email-body"
                      data-testid="email-body"
                      rows={8}
                      style={{
                        ...styles.input,
                        resize: "vertical",
                        lineHeight: 1.6,
                      }}
                      value={template.body}
                      onChange={(event) =>
                        updateTemplate("body", event.target.value)
                      }
                    />
                  </div>
                </div>
              ) : (
                <div
                  data-testid="email-preview"
                  style={previewStyles(template)}
                  aria-label="Email preview"
                >
                  <div
                    style={{ fontSize: 11, color: "#667085", marginBottom: 12 }}
                  >
                    INBOX PREVIEW
                  </div>
                  <div style={{ fontWeight: 750, fontSize: 18 }}>
                    {template.subject || "(No subject)"}
                  </div>
                  <div style={{ color: "#667085", fontSize: 12, marginTop: 5 }}>
                    {template.preheader || "(No preheader)"}
                  </div>
                  <div
                    style={{ borderTop: "1px solid #e5e9f0", margin: "18px 0" }}
                  />
                  <div
                    style={{
                      whiteSpace: "pre-wrap",
                      lineHeight: 1.7,
                      fontSize: 14,
                    }}
                  >
                    {template.body || "(No email body)"}
                  </div>
                </div>
              )}

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 10,
                  marginTop: 17,
                  flexWrap: "wrap",
                }}
              >
                <span style={styles.muted}>
                  Preview updates from the current template.
                </span>
                <button
                  type="button"
                  style={styles.button}
                  onClick={() => setPreviewMode((current) => !current)}
                  aria-pressed={previewMode}
                >
                  {previewMode ? "Preview enabled" : "Enable preview"}
                </button>
              </div>
              {previewMode && activeTab === "editor" && (
                <div
                  data-testid="email-preview"
                  style={previewStyles(template)}
                  aria-label="Email preview"
                >
                  <div
                    style={{ fontSize: 11, color: "#667085", marginBottom: 12 }}
                  >
                    LIVE PREVIEW
                  </div>
                  <div style={{ fontWeight: 750, fontSize: 18 }}>
                    {template.subject || "(No subject)"}
                  </div>
                  <div style={{ color: "#667085", fontSize: 12, marginTop: 5 }}>
                    {template.preheader || "(No preheader)"}
                  </div>
                  <div
                    style={{ borderTop: "1px solid #e5e9f0", margin: "18px 0" }}
                  />
                  <div
                    style={{
                      whiteSpace: "pre-wrap",
                      lineHeight: 1.7,
                      fontSize: 14,
                    }}
                  >
                    {template.body || "(No email body)"}
                  </div>
                </div>
              )}
            </section>

            <section data-testid="campaign-schedule" style={styles.card}>
              <div style={styles.eyebrow}>03 · Delivery</div>
              <h2 style={{ ...styles.sectionTitle, marginTop: 5 }}>
                Schedule or send
              </h2>
              <p style={styles.sectionDescription}>
                Choose a delivery time or start the campaign immediately.
              </p>

              <label style={styles.label} htmlFor="schedule-at">
                Schedule date and time
              </label>
              <input
                ref={scheduleInputRef}
                id="schedule-at"
                data-testid="schedule-at"
                type="datetime-local"
                style={{ ...styles.input, maxWidth: 360 }}
                value={scheduleAt}
                onChange={(event) => {
                  setScheduleAt(event.target.value);
                  setError("");
                }}
              />

              {scheduledLabel && status === "Scheduled" && (
                <p role="status" style={{ color: "#9a6700", fontSize: 13 }}>
                  Scheduled for {scheduledLabel}
                </p>
              )}

              {error && (
                <p
                  data-testid="campaign-error"
                  role="alert"
                  style={{ color: "#b42318", fontSize: 13 }}
                >
                  {error}
                </p>
              )}

              <div
                style={{
                  display: "flex",
                  gap: 9,
                  flexWrap: "wrap",
                  marginTop: 15,
                }}
              >
                <button
                  type="button"
                  data-testid="schedule-campaign"
                  style={styles.button}
                  onClick={scheduleCampaign}
                  disabled={status === "Sending" || status === "Sent"}
                >
                  Schedule campaign
                </button>
                <button
                  type="button"
                  data-testid="send-campaign"
                  style={styles.primary}
                  onClick={sendNow}
                  disabled={status === "Sending" || status === "Sent"}
                >
                  Send now
                </button>
              </div>
              <p style={{ ...styles.muted, marginTop: 12 }}>
                Delivery is simulated locally. No emails are sent.
              </p>
            </section>
          </div>

          <aside>
            <section data-testid="campaign-report" style={styles.card}>
              <div className={styles.eyebrow}>Campaign analytics</div>
              <h2 style={{ ...styles.sectionTitle, marginTop: 5 }}>
                Performance
              </h2>
              <p style={styles.sectionDescription}>
                {status === "Sent"
                  ? "Delivery results for this campaign."
                  : "Metrics will appear after the campaign is delivered."}
              </p>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 10,
                }}
              >
                {[
                  [
                    "Recipients",
                    status === "Sent" ? report.recipients : recipientEstimate,
                  ],
                  ["Delivered", report.delivered],
                  ["Opens", report.opens],
                  ["Clicks", report.clicks],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    style={{
                      padding: 13,
                      border: "1px solid #e8ebf0",
                      borderRadius: 9,
                    }}
                  >
                    <div style={styles.muted}>{label}</div>
                    <div
                      style={{ fontSize: 22, fontWeight: 800, marginTop: 5 }}
                    >
                      {Number(value).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  borderTop: "1px solid #edf0f4",
                  marginTop: 16,
                  paddingTop: 14,
                  fontSize: 13,
                }}
              >
                <span style={styles.muted}>Delivery rate</span>
                <strong>{report.deliveryRate}</strong>
              </div>

              {status === "Sending" && (
                <div style={{ marginTop: 15 }}>
                  <p role="status" style={{ color: "#2459b5", fontSize: 13 }}>
                    Delivery is in progress.
                  </p>
                </div>
              )}
              {status === "Sent" && (
                <p
                  role="status"
                  style={{ color: "#067647", fontSize: 13, marginBottom: 0 }}
                >
                  Campaign delivery completed.
                </p>
              )}
            </section>

            <section style={styles.card}>
              <div className={styles.eyebrow}>Campaign summary</div>
              <h2 style={{ ...styles.sectionTitle, marginTop: 5 }}>
                {template.name || "Untitled campaign"}
              </h2>
              <p style={{ ...styles.muted, marginTop: 8 }}>
                {selectedSegment.label}
              </p>
              <div
                style={{ borderTop: "1px solid #edf0f4", margin: "14px 0" }}
              />
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: 13,
                }}
              >
                <span style={styles.muted}>Audience estimate</span>
                <strong>{recipientEstimate.toLocaleString()}</strong>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: 13,
                  marginTop: 12,
                }}
              >
                <span style={styles.muted}>Current status</span>
                <strong style={{ color: statusColor }}>{status}</strong>
              </div>
              {scheduledLabel && status === "Scheduled" && (
                <div style={{ marginTop: 12, fontSize: 12, color: "#9a6700" }}>
                  {scheduledLabel}
                </div>
              )}
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}

function previewStyles(template) {
  return {
    marginTop: 17,
    padding: 20,
    border: "1px solid #e1e6ee",
    borderRadius: 10,
    background: "#fff",
    minHeight: 150,
  };
}

export default App;
