import React, { useState } from "react";

const initialAttributes = {
  subject: {
    userId: "user-101",
    role: "employee",
    department: "engineering",
    clearance: "confidential",
  },
  resource: {
    resourceId: "document-201",
    ownerId: "user-101",
    department: "engineering",
    classification: "internal",
  },
  action: "read",
  environment: {
    network: "corporate",
    mfaVerified: true,
    accessTime: "business-hours",
  },
};

const clearanceLevels = {
  public: 1,
  internal: 2,
  confidential: 3,
  restricted: 4,
};

export function evaluatePolicy({ subject, resource, action, environment }) {
  const deny = (matchedRule, explanation) => ({
    decision: "deny",
    matchedRule,
    explanation,
  });

  const allow = (matchedRule, explanation) => ({
    decision: "allow",
    matchedRule,
    explanation,
  });

  if (
    clearanceLevels[resource.classification] >
    clearanceLevels[subject.clearance]
  ) {
    return deny(
      "DENY-CLASSIFICATION",
      `The resource classification (${resource.classification}) exceeds the subject clearance (${subject.clearance}).`,
    );
  }

  const isWriteAction = ["update", "delete"].includes(action);

  if (isWriteAction && !environment.mfaVerified) {
    return deny(
      "DENY-MFA",
      "MFA verification is required for update and delete actions.",
    );
  }

  if (isWriteAction && environment.network !== "corporate") {
    return deny(
      "DENY-NETWORK",
      "Update and delete actions are permitted only from the corporate network.",
    );
  }

  if (isWriteAction && environment.accessTime !== "business-hours") {
    return deny(
      "DENY-ACCESS-TIME",
      "Update and delete actions are permitted only during business hours.",
    );
  }

  if (subject.role === "admin") {
    return allow(
      "ALLOW-ADMIN",
      "The subject has the administrator role and no explicit deny rule matched.",
    );
  }

  if (
    resource.ownerId === subject.userId &&
    ["read", "update"].includes(action)
  ) {
    return allow(
      "ALLOW-OWNER",
      "The subject owns this resource and the requested action is permitted for owners.",
    );
  }

  if (action === "read" && resource.department === subject.department) {
    return allow(
      "ALLOW-SAME-DEPARTMENT",
      "The subject and resource belong to the same department, and the subject has sufficient clearance.",
    );
  }

  return deny(
    "DENY-DEFAULT",
    "No policy rule grants this request access. Access is denied by default.",
  );
}

const inputStyle = {
  width: "100%",
  boxSizing: "border-box",
  padding: "10px 12px",
  border: "1px solid #cbd5e1",
  borderRadius: "7px",
  background: "#fff",
  color: "#172033",
  fontSize: "14px",
};

const sectionStyle = {
  border: "1px solid #e2e8f0",
  borderRadius: "10px",
  padding: "16px",
  background: "#fff",
};

function Field({ label, value, onChange, options, type = "select" }) {
  return (
    <label
      style={{ display: "grid", gap: "6px", fontSize: "13px", fontWeight: 600 }}
    >
      {label}
      {type === "select" ? (
        <select
          aria-label={label}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          style={inputStyle}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      ) : (
        <input
          aria-label={label}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          style={inputStyle}
        />
      )}
    </label>
  );
}

const roleOptions = [
  { value: "employee", label: "Employee" },
  { value: "admin", label: "Administrator" },
];

const departmentOptions = [
  { value: "engineering", label: "Engineering" },
  { value: "finance", label: "Finance" },
  { value: "hr", label: "Human Resources" },
];

const clearanceOptions = [
  { value: "public", label: "Public" },
  { value: "internal", label: "Internal" },
  { value: "confidential", label: "Confidential" },
  { value: "restricted", label: "Restricted" },
];

const classificationOptions = clearanceOptions;

const actionOptions = [
  { value: "read", label: "Read" },
  { value: "update", label: "Update" },
  { value: "delete", label: "Delete" },
];

const networkOptions = [
  { value: "corporate", label: "Corporate" },
  { value: "public", label: "Public network" },
];

const timeOptions = [
  { value: "business-hours", label: "Business hours" },
  { value: "after-hours", label: "After hours" },
];

export function App() {
  const [attributes, setAttributes] = useState(initialAttributes);
  const [result, setResult] = useState(null);

  const updateAttribute = (group, field, value) => {
    setAttributes((current) => ({
      ...current,
      [group]: {
        ...current[group],
        [field]: value,
      },
    }));
  };

  const handleEvaluate = () => {
    setResult(evaluatePolicy(attributes));
  };

  const handleReset = () => {
    setAttributes(initialAttributes);
    setResult(null);
  };

  const updateAction = (value) => {
    setAttributes((current) => ({ ...current, action: value }));
  };

  const updateMfa = (event) => {
    updateAttribute("environment", "mfaVerified", event.target.checked);
  };

  const field = (group, key, label, options) => (
    <Field
      label={label}
      value={attributes[group][key]}
      options={options}
      type={options ? "select" : "text"}
      onChange={(value) => updateAttribute(group, key, value)}
    />
  );

  return (
    <main
      data-testid="abac-playground"
      style={{
        maxWidth: "1050px",
        margin: "0 auto",
        padding: "28px 20px",
        color: "#172033",
        fontFamily: "Arial, sans-serif",
        background: "#f8fafc",
        minHeight: "100vh",
      }}
    >
      <header style={{ marginBottom: "24px" }}>
        <p
          style={{
            color: "#64748b",
            fontSize: "12px",
            fontWeight: 700,
            letterSpacing: "1.5px",
          }}
        >
          ACCESS CONTROL LAB
        </p>
        <h1 style={{ margin: "5px 0", fontSize: "28px" }}>
          ABAC Policy Playground
        </h1>
        <p style={{ color: "#64748b", lineHeight: 1.6, margin: 0 }}>
          Evaluate access requests using subject, resource, action, and
          environment attributes.
        </p>
      </header>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
          gap: "14px",
        }}
      >
        <section style={sectionStyle}>
          <h2 style={{ fontSize: "16px", marginTop: 0 }}>Subject attributes</h2>
          <div style={{ display: "grid", gap: "12px" }}>
            {field("subject", "userId", "User ID", undefined)}
            {field("subject", "role", "Role", roleOptions)}
            {field("subject", "department", "Department", departmentOptions)}
            {field("subject", "clearance", "Clearance", clearanceOptions)}
          </div>
        </section>

        <section style={sectionStyle}>
          <h2 style={{ fontSize: "16px", marginTop: 0 }}>
            Resource attributes
          </h2>
          <div style={{ display: "grid", gap: "12px" }}>
            {field("resource", "resourceId", "Resource ID")}
            {field("resource", "ownerId", "Owner ID")}
            {field("resource", "department", "Department", departmentOptions)}
            {field(
              "resource",
              "classification",
              "Classification",
              classificationOptions,
            )}
          </div>
        </section>

        <section style={sectionStyle}>
          <h2 style={{ fontSize: "16px", marginTop: 0 }}>Action</h2>
          <Field
            label="Requested action"
            value={attributes.action}
            options={actionOptions}
            onChange={updateAction}
          />
        </section>

        <section style={sectionStyle}>
          <h2 style={{ fontSize: "16px", marginTop: 0 }}>
            Environment attributes
          </h2>
          <div style={{ display: "grid", gap: "12px" }}>
            {field("environment", "network", "Network", networkOptions)}
            {field("environment", "accessTime", "Access time", timeOptions)}
            <label
              style={{
                display: "flex",
                gap: "9px",
                alignItems: "center",
                fontSize: "13px",
                fontWeight: 600,
              }}
            >
              <input
                type="checkbox"
                aria-label="MFA verified"
                checked={attributes.environment.mfaVerified}
                onChange={updateMfa}
              />
              MFA verified
            </label>
          </div>
        </section>
      </div>

      <div
        style={{
          display: "flex",
          gap: "10px",
          margin: "20px 0",
          flexWrap: "wrap",
        }}
      >
        <button
          type="button"
          data-testid="evaluate-button"
          onClick={handleEvaluate}
          style={{
            border: 0,
            borderRadius: "7px",
            padding: "11px 20px",
            background: "#1d4ed8",
            color: "#fff",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          Evaluate policy
        </button>
        <button
          type="button"
          data-testid="reset-button"
          onClick={handleReset}
          style={{
            border: "1px solid #cbd5e1",
            borderRadius: "7px",
            padding: "11px 20px",
            background: "#fff",
            color: "#334155",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          Reset
        </button>
      </div>

      <section
        data-testid="evaluation-result"
        aria-live="polite"
        style={{
          ...sectionStyle,
          borderColor: result
            ? result.decision === "allow"
              ? "#86efac"
              : "#fca5a5"
            : "#e2e8f0",
        }}
      >
        <h2 style={{ fontSize: "16px", marginTop: 0 }}>Evaluation result</h2>

        {!result ? (
          <p style={{ color: "#64748b", marginBottom: 0 }}>
            Configure the attributes and evaluate the policy to see the access
            decision.
          </p>
        ) : (
          <>
            <p
              style={{
                fontSize: "22px",
                fontWeight: 800,
                margin: "8px 0 14px",
                color: result.decision === "allow" ? "#15803d" : "#b91c1c",
              }}
            >
              {result.decision.toUpperCase()}
            </p>
            <div style={{ display: "grid", gap: "8px" }}>
              <div>
                <strong>Matched rule</strong>
                <p
                  data-testid="matched-rule"
                  style={{ margin: "4px 0", color: "#334155" }}
                >
                  {result.matchedRule}
                </p>
              </div>
              <div>
                <strong>Explanation</strong>
                <p
                  data-testid="decision-explanation"
                  style={{ margin: "4px 0", color: "#475569", lineHeight: 1.6 }}
                >
                  {result.explanation}
                </p>
              </div>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
