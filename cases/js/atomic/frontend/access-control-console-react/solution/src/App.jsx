import { useMemo, useState } from "react";

const ROLES = [
  { id: "admin", name: "Admin" },
  { id: "editor", name: "Editor" },
  { id: "viewer", name: "Viewer" },
];

const ACTIONS = ["View", "Create", "Update", "Delete"];

const RESOURCES = [
  { id: "organization", name: "Organization", parentId: null },
  { id: "projects", name: "Projects", parentId: "organization" },
  { id: "project-alpha", name: "Project Alpha", parentId: "projects" },
  { id: "project-beta", name: "Project Beta", parentId: "projects" },
  { id: "billing", name: "Billing", parentId: "organization" },
  { id: "reports", name: "Reports", parentId: "organization" },
];

const INITIAL_USERS = [
  { id: "alice", name: "Alice Johnson", roles: ["admin"] },
  { id: "ben", name: "Ben Carter", roles: ["editor"] },
  { id: "cara", name: "Cara Williams", roles: ["viewer"] },
];

function ruleKey(roleId, resourceId, action) {
  return `${roleId}:${resourceId}:${action}`;
}

function createInitialRules() {
  const rules = {};

  for (const resource of RESOURCES) {
    for (const action of ACTIONS) {
      rules[ruleKey("admin", resource.id, action)] = "allow";
    }
  }

  ["View", "Create", "Update"].forEach((action) => {
    rules[ruleKey("editor", "projects", action)] = "allow";
  });

  rules[ruleKey("editor", "reports", "View")] = "allow";
  rules[ruleKey("viewer", "projects", "View")] = "allow";
  rules[ruleKey("viewer", "reports", "View")] = "allow";

  return rules;
}

const INITIAL_RULES = createInitialRules();

const resourceById = (id) => RESOURCES.find((item) => item.id === id);
const roleById = (id) => ROLES.find((item) => item.id === id);

function resolveRoleRule(rules, roleId, resourceId, action) {
  let current = resourceById(resourceId);

  while (current) {
    const decision = rules[ruleKey(roleId, current.id, action)];

    if (decision && decision !== "inherit") {
      return {
        decision,
        source: current.name,
        inherited: current.id !== resourceId,
      };
    }

    current = current.parentId ? resourceById(current.parentId) : null;
  }

  return {
    decision: "deny",
    source: "Default policy",
    inherited: true,
  };
}

function evaluateUser(rules, users, userId, resourceId, action) {
  const user = users.find((item) => item.id === userId);

  if (!user || user.roles.length === 0) {
    return {
      decision: "deny",
      explanation: "The user has no assigned roles.",
      sources: [],
    };
  }

  const evaluations = user.roles.map((roleId) => ({
    roleId,
    roleName: roleById(roleId)?.name ?? roleId,
    ...resolveRoleRule(rules, roleId, resourceId, action),
  }));

  const explicitDeny = evaluations.find(
    (item) => item.decision === "deny" && item.source !== "Default policy",
  );

  if (explicitDeny) {
    return {
      decision: "deny",
      explanation: `${explicitDeny.roleName} explicitly denies ${action} on ${resourceById(resourceId)?.name}. Deny takes precedence.`,
      sources: evaluations,
    };
  }

  const allowed = evaluations.filter((item) => item.decision === "allow");

  if (allowed.length > 0) {
    return {
      decision: "allow",
      explanation: `${allowed.map((item) => item.roleName).join(", ")} grants ${action} on ${resourceById(resourceId)?.name}.`,
      sources: evaluations,
    };
  }

  return {
    decision: "deny",
    explanation: `No assigned role grants ${action} on ${resourceById(resourceId)?.name}. Default policy denies access.`,
    sources: evaluations,
  };
}

function getEffectiveRule(rules, roleId, resourceId, action) {
  return resolveRoleRule(rules, roleId, resourceId, action);
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f4f6fa",
    color: "#202b3c",
    fontFamily: "Inter, system-ui, sans-serif",
    padding: 24,
    boxSizing: "border-box",
  },
  container: {
    maxWidth: 1440,
    margin: "0 auto",
  },
  panel: {
    background: "#fff",
    border: "1px solid #e3e8f0",
    borderRadius: 12,
    padding: 18,
    minWidth: 0,
  },
  label: {
    display: "block",
    fontSize: 13,
    fontWeight: 600,
    marginBottom: 6,
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "10px 12px",
    border: "1px solid #d4dbe6",
    borderRadius: 8,
    background: "#fff",
    color: "#202b3c",
    fontSize: 14,
  },
  button: {
    border: 0,
    borderRadius: 8,
    padding: "10px 14px",
    background: "#3157d5",
    color: "#fff",
    cursor: "pointer",
    fontWeight: 600,
  },
  secondary: {
    border: "1px solid #d4dbe6",
    borderRadius: 8,
    padding: "9px 13px",
    background: "#fff",
    color: "#34425a",
    cursor: "pointer",
    fontWeight: 600,
  },
  muted: {
    color: "#718096",
    fontSize: 13,
  },
};

function DecisionLabel({ decision, inherited = false }) {
  const color =
    decision === "allow"
      ? "#18794e"
      : decision === "deny"
        ? "#b42318"
        : "#64748b";

  return (
    <span
      style={{
        color,
        fontWeight: 700,
        fontSize: 12,
        whiteSpace: "nowrap",
      }}
    >
      {decision.toUpperCase()}
      {inherited ? " · inherited" : ""}
    </span>
  );
}

function SelectField({ label, testId, value, onChange, options }) {
  return (
    <label>
      <span style={styles.label}>{label}</span>
      <select
        aria-label={label}
        data-testid={testId}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        style={styles.input}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function App() {
  const [rules, setRules] = useState(() => ({ ...INITIAL_RULES }));
  const [users, setUsers] = useState(() =>
    INITIAL_USERS.map((user) => ({ ...user, roles: [...user.roles] })),
  );
  const [pending, setPending] = useState([]);
  const [audit, setAudit] = useState([]);

  const [selectedRole, setSelectedRole] = useState("editor");
  const [selectedResource, setSelectedResource] = useState("projects");
  const [selectedAction, setSelectedAction] = useState("View");
  const [selectedDecision, setSelectedDecision] = useState("allow");

  const [assignmentUser, setAssignmentUser] = useState("ben");
  const [assignmentRole, setAssignmentRole] = useState("viewer");
  const [assignmentOperation, setAssignmentOperation] = useState("add");

  const [simulationUser, setSimulationUser] = useState("ben");
  const [simulationResource, setSimulationResource] = useState("project-alpha");
  const [simulationAction, setSimulationAction] = useState("View");
  const [simulation, setSimulation] = useState(null);

  const [notice, setNotice] = useState("");

  const roleOptions = ROLES.map((role) => ({
    value: role.id,
    label: role.name,
  }));

  const resourceOptions = RESOURCES.map((resource) => ({
    value: resource.id,
    label: resource.name,
  }));

  const actionOptions = ACTIONS.map((action) => ({
    value: action,
    label: action,
  }));

  const decisionOptions = [
    { value: "allow", label: "Allow" },
    { value: "deny", label: "Deny" },
    { value: "inherit", label: "Inherit" },
  ];

  const projectedUsers = useMemo(() => {
    let result = users.map((user) => ({
      ...user,
      roles: [...user.roles],
    }));

    pending.forEach((change) => {
      if (change.type !== "assignment") return;

      result = result.map((user) => {
        if (user.id !== change.userId) return user;

        const roles = new Set(user.roles);

        if (change.operation === "add") {
          roles.add(change.roleId);
        } else {
          roles.delete(change.roleId);
        }

        return { ...user, roles: [...roles] };
      });
    });

    return result;
  }, [users, pending]);

  function stagePermission() {
    const key = ruleKey(selectedRole, selectedResource, selectedAction);
    const originalValue = rules[key] ?? "inherit";

    if (originalValue === selectedDecision) {
      setPending((current) =>
        current.filter(
          (change) => !(change.type === "permission" && change.key === key),
        ),
      );
      setNotice("No permission change is needed.");
      return;
    }

    const change = {
      id: `permission-${key}`,
      type: "permission",
      key,
      roleId: selectedRole,
      resourceId: selectedResource,
      action: selectedAction,
      previousValue: originalValue,
      newValue: selectedDecision,
    };

    setPending((current) => {
      const existing = current.findIndex(
        (item) => item.type === "permission" && item.key === key,
      );

      if (existing === -1) return [...current, change];

      return current.map((item, index) =>
        index === existing
          ? { ...change, previousValue: item.previousValue }
          : item,
      );
    });

    setNotice("Permission change added to review.");
  }

  function stageAssignment() {
    const user = projectedUsers.find((item) => item.id === assignmentUser);

    if (!user) return;

    const hasRole = user.roles.includes(assignmentRole);

    if (assignmentOperation === "add" && hasRole) {
      setNotice("This user already has that role.");
      return;
    }

    if (assignmentOperation === "remove" && !hasRole) {
      setNotice("This user does not have that role.");
      return;
    }

    const originalUser = users.find((item) => item.id === assignmentUser);
    const originallyAssigned = originalUser.roles.includes(assignmentRole);

    const matchingChange = pending.find(
      (item) =>
        item.type === "assignment" &&
        item.userId === assignmentUser &&
        item.roleId === assignmentRole,
    );

    const desiredOperation = assignmentOperation;
    const originalOperation = originallyAssigned ? "add" : "remove";

    if (desiredOperation === originalOperation) {
      setPending((current) =>
        current.filter(
          (item) =>
            !(
              item.type === "assignment" &&
              item.userId === assignmentUser &&
              item.roleId === assignmentRole
            ),
        ),
      );
      setNotice("Assignment change removed from review.");
      return;
    }

    const change = {
      id: `assignment-${assignmentUser}-${assignmentRole}`,
      type: "assignment",
      userId: assignmentUser,
      userName: user.name,
      roleId: assignmentRole,
      roleName: roleById(assignmentRole).name,
      operation: desiredOperation,
      previousValue: originallyAssigned ? "Assigned" : "Not assigned",
      newValue: desiredOperation === "add" ? "Assigned" : "Not assigned",
    };

    setPending((current) => {
      const existing = current.findIndex(
        (item) =>
          item.type === "assignment" &&
          item.userId === assignmentUser &&
          item.roleId === assignmentRole,
      );

      if (existing === -1) return [...current, change];

      return current.map((item, index) =>
        index === existing
          ? { ...change, previousValue: item.previousValue }
          : item,
      );
    });

    if (matchingChange) {
      setNotice("Assignment change updated.");
    } else {
      setNotice("Assignment change added to review.");
    }
  }

  function applyChanges() {
    if (pending.length === 0) return;

    let nextRules = { ...rules };
    let nextUsers = users.map((user) => ({
      ...user,
      roles: [...user.roles],
    }));

    const timestamp = new Date().toISOString();

    const auditEntries = pending.map((change, index) => {
      if (change.type === "permission") {
        nextRules[change.key] = change.newValue;

        return {
          id: `${timestamp}-${index}`,
          actor: "Admin",
          action: "Permission changed",
          target: `${roleById(change.roleId).name} · ${resourceById(change.resourceId).name} · ${change.action}`,
          previousValue: change.previousValue,
          newValue: change.newValue,
          timestamp,
        };
      }

      nextUsers = nextUsers.map((user) => {
        if (user.id !== change.userId) return user;

        const roleSet = new Set(user.roles);

        if (change.operation === "add") {
          roleSet.add(change.roleId);
        } else {
          roleSet.delete(change.roleId);
        }

        return { ...user, roles: [...roleSet] };
      });

      return {
        id: `${timestamp}-${index}`,
        actor: "Admin",
        action: change.operation === "add" ? "Role assigned" : "Role removed",
        target: `${change.userName} · ${change.roleName}`,
        previousValue: change.previousValue,
        newValue: change.newValue,
        timestamp,
      };
    });

    setRules(nextRules);
    setUsers(nextUsers);
    setAudit((current) => [...auditEntries, ...current]);
    setPending([]);
    setSimulation(null);
    setNotice("All changes applied successfully.");
  }

  function discardChanges() {
    setPending([]);
    setNotice("Pending changes discarded.");
    setSimulation(null);
  }

  function runSimulation() {
    const result = evaluateUser(
      rules,
      users,
      simulationUser,
      simulationResource,
      simulationAction,
    );

    setSimulation(result);
  }

  const selectedRoleName = roleById(selectedRole)?.name;

  return (
    <main style={styles.page} data-testid="access-control-console">
      <div style={styles.container}>
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 16,
            marginBottom: 24,
          }}
        >
          <div>
            <p
              style={{
                color: "#3157d5",
                fontWeight: 700,
                fontSize: 12,
                letterSpacing: 1.5,
                margin: "0 0 6px",
              }}
            >
              SECURITY ADMINISTRATION
            </p>
            <h1 style={{ fontSize: 28, margin: 0 }}>Access Control Console</h1>
            <p style={styles.muted}>
              Manage roles, permissions, assignments, and policy decisions.
            </p>
          </div>

          <div
            style={{
              background: "#fff",
              border: "1px solid #e3e8f0",
              borderRadius: 9,
              padding: "9px 13px",
              fontSize: 13,
            }}
          >
            <strong>Admin</strong>
            <span style={{ color: "#718096" }}> · Demo actor</span>
          </div>
        </header>

        {notice && (
          <div
            role="status"
            style={{
              padding: 12,
              marginBottom: 16,
              borderRadius: 8,
              background: "#edf5ff",
              color: "#2456a6",
              fontSize: 13,
            }}
          >
            {notice}
          </div>
        )}

        <section style={{ ...styles.panel, marginBottom: 18 }}>
          <h2 style={{ fontSize: 17, marginTop: 0 }}>Permission editor</h2>
          <p style={styles.muted}>
            Configure a role's direct rule for a resource and action. Inherited
            rules are resolved from the nearest ancestor.
          </p>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
              gap: 12,
              alignItems: "end",
            }}
          >
            <SelectField
              label="Role"
              testId="role-selector"
              value={selectedRole}
              onChange={setSelectedRole}
              options={roleOptions}
            />

            <SelectField
              label="Resource"
              testId="resource-selector"
              value={selectedResource}
              onChange={setSelectedResource}
              options={resourceOptions}
            />

            <SelectField
              label="Action"
              testId="permission-action"
              value={selectedAction}
              onChange={setSelectedAction}
              options={actionOptions}
            />

            <SelectField
              label="Rule"
              testId="permission-decision"
              value={selectedDecision}
              onChange={setSelectedDecision}
              options={decisionOptions}
            />

            <button
              data-testid="stage-permission"
              type="button"
              onClick={stagePermission}
              style={styles.button}
            >
              Stage permission
            </button>
          </div>

          <p style={{ ...styles.muted, marginBottom: 0 }}>
            Current direct rule:{" "}
            <strong>
              {rules[ruleKey(selectedRole, selectedResource, selectedAction)] ??
                "inherit"}
            </strong>
          </p>
        </section>

        <section style={{ ...styles.panel, marginBottom: 18 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 12,
              alignItems: "center",
            }}
          >
            <div>
              <h2 style={{ fontSize: 17, margin: 0 }}>Access matrix</h2>
              <p style={styles.muted}>
                Effective permissions for {selectedRoleName}.
              </p>
            </div>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table
              data-testid="access-matrix"
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: 13,
                minWidth: 600,
              }}
            >
              <thead>
                <tr>
                  <th style={tableHeader}>Resource</th>
                  {ACTIONS.map((action) => (
                    <th key={action} style={tableHeader}>
                      {action}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {RESOURCES.map((resource) => (
                  <tr key={resource.id} data-testid="matrix-row">
                    <td style={tableCell}>
                      <span style={{ paddingLeft: resource.parentId ? 18 : 0 }}>
                        {resource.parentId && (
                          <span aria-hidden="true">↳ </span>
                        )}
                        <span>{resource.name}</span>
                      </span>
                    </td>

                    {ACTIONS.map((action) => {
                      const result = getEffectiveRule(
                        rules,
                        selectedRole,
                        resource.id,
                        action,
                      );

                      const direct =
                        rules[ruleKey(selectedRole, resource.id, action)] ??
                        "inherit";

                      return (
                        <td key={action} style={tableCell}>
                          <DecisionLabel
                            decision={result.decision}
                            inherited={direct === "inherit"}
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p style={styles.muted}>
            Inherited permissions use the nearest explicit ancestor rule.
            Missing rules default to Deny.
          </p>
        </section>

        <section style={{ ...styles.panel, marginBottom: 18 }}>
          <h2 style={{ fontSize: 17, marginTop: 0 }}>User assignments</h2>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: 12,
              alignItems: "end",
              marginBottom: 16,
            }}
          >
            <SelectField
              label="User"
              testId="user-role-selector"
              value={assignmentUser}
              onChange={setAssignmentUser}
              options={users.map((user) => ({
                value: user.id,
                label: user.name,
              }))}
            />

            <SelectField
              label="Role"
              testId="assignment-role"
              value={assignmentRole}
              onChange={setAssignmentRole}
              options={roleOptions}
            />

            <SelectField
              label="Operation"
              testId="assignment-operation"
              value={assignmentOperation}
              onChange={setAssignmentOperation}
              options={[
                { value: "add", label: "Assign role" },
                { value: "remove", label: "Remove role" },
              ]}
            />

            <button
              data-testid="stage-assignment"
              type="button"
              onClick={stageAssignment}
              style={styles.button}
            >
              Stage assignment
            </button>
          </div>

          <div data-testid="user-list" style={{ display: "grid", gap: 10 }}>
            {projectedUsers.map((user) => (
              <div
                key={user.id}
                data-testid="user-item"
                style={{
                  padding: 12,
                  border: "1px solid #e8ecf2",
                  borderRadius: 9,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 10,
                }}
              >
                <strong>{user.name}</strong>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {user.roles.length ? (
                    user.roles.map((roleId) => (
                      <span
                        key={roleId}
                        style={{
                          padding: "5px 9px",
                          borderRadius: 20,
                          background: "#edf1f8",
                          color: "#34425a",
                          fontSize: 12,
                        }}
                      >
                        {roleById(roleId)?.name ?? roleId}
                      </span>
                    ))
                  ) : (
                    <span style={styles.muted}>No roles assigned</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section
          data-testid="policy-simulator"
          style={{ ...styles.panel, marginBottom: 18 }}
        >
          <h2 style={{ fontSize: 17, marginTop: 0 }}>Policy simulator</h2>
          <p style={styles.muted}>
            Evaluate effective access using applied rules and current user
            assignments.
          </p>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
              gap: 12,
              alignItems: "end",
            }}
          >
            <SelectField
              label="User"
              testId="simulation-user"
              value={simulationUser}
              onChange={(value) => {
                setSimulationUser(value);
                setSimulation(null);
              }}
              options={users.map((user) => ({
                value: user.id,
                label: user.name,
              }))}
            />

            <SelectField
              label="Resource"
              testId="simulation-resource"
              value={simulationResource}
              onChange={(value) => {
                setSimulationResource(value);
                setSimulation(null);
              }}
              options={resourceOptions}
            />

            <SelectField
              label="Action"
              testId="simulation-action"
              value={simulationAction}
              onChange={(value) => {
                setSimulationAction(value);
                setSimulation(null);
              }}
              options={actionOptions}
            />

            <button
              data-testid="simulate-policy"
              type="button"
              onClick={runSimulation}
              style={styles.button}
            >
              Simulate access
            </button>
          </div>

          {simulation && (
            <div
              data-testid="simulation-result"
              role="status"
              style={{
                marginTop: 16,
                padding: 16,
                borderRadius: 9,
                border: `1px solid ${
                  simulation.decision === "allow" ? "#b7e1cc" : "#f0c4c0"
                }`,
                background:
                  simulation.decision === "allow" ? "#f0faf5" : "#fff5f4",
              }}
            >
              <strong
                style={{
                  color:
                    simulation.decision === "allow" ? "#18794e" : "#b42318",
                  fontSize: 16,
                }}
              >
                {simulation.decision.toUpperCase()}
              </strong>

              <p style={{ marginBottom: 8, fontSize: 13 }}>
                {simulation.explanation}
              </p>

              {simulation.sources.map((source) => (
                <p
                  key={source.roleId}
                  style={{ ...styles.muted, margin: "4px 0" }}
                >
                  {source.roleName}: {source.decision.toUpperCase()} ·{" "}
                  {source.source}
                  {source.inherited ? " (inherited)" : ""}
                </p>
              ))}
            </div>
          )}
        </section>

        <section
          data-testid="change-review"
          style={{ ...styles.panel, marginBottom: 18 }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            <div>
              <h2 style={{ fontSize: 17, margin: 0 }}>Change review</h2>
              <p style={styles.muted}>
                {pending.length} pending change{pending.length === 1 ? "" : "s"}
              </p>
            </div>

            <div style={{ display: "flex", gap: 8 }}>
              <button
                data-testid="discard-changes"
                type="button"
                onClick={discardChanges}
                disabled={pending.length === 0}
                style={{
                  ...styles.secondary,
                  opacity: pending.length === 0 ? 0.5 : 1,
                }}
              >
                Discard
              </button>

              <button
                data-testid="apply-changes"
                type="button"
                onClick={applyChanges}
                disabled={pending.length === 0}
                style={{
                  ...styles.button,
                  opacity: pending.length === 0 ? 0.5 : 1,
                }}
              >
                Apply changes
              </button>
            </div>
          </div>

          {pending.length === 0 ? (
            <p style={styles.muted}>No pending changes to review.</p>
          ) : (
            <div style={{ display: "grid", gap: 10 }}>
              {pending.map((change) => (
                <div
                  key={change.id}
                  data-testid="pending-change"
                  style={{
                    padding: 12,
                    border: "1px solid #e8ecf2",
                    borderRadius: 9,
                    fontSize: 13,
                  }}
                >
                  <strong>
                    {change.type === "permission"
                      ? "Permission change"
                      : "Role assignment"}
                  </strong>
                  <p style={{ margin: "6px 0" }}>
                    {change.type === "permission"
                      ? `${roleById(change.roleId).name} · ${resourceById(change.resourceId).name} · ${change.action}`
                      : `${change.userName} · ${change.roleName}`}
                  </p>
                  <span style={styles.muted}>
                    {change.previousValue} → {change.newValue}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section data-testid="audit-log" style={styles.panel}>
          <h2 style={{ fontSize: 17, marginTop: 0 }}>Audit log</h2>
          <p style={styles.muted}>
            Applied policy and assignment changes, newest first.
          </p>

          {audit.length === 0 ? (
            <p style={styles.muted}>No changes have been applied yet.</p>
          ) : (
            <div style={{ display: "grid", gap: 10 }}>
              {audit.map((entry) => (
                <div
                  key={entry.id}
                  data-testid="audit-entry"
                  style={{
                    padding: 12,
                    border: "1px solid #e8ecf2",
                    borderRadius: 9,
                    fontSize: 13,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      flexWrap: "wrap",
                      gap: 8,
                    }}
                  >
                    <strong>{entry.action}</strong>
                    <span style={styles.muted}>
                      {new Date(entry.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <p style={{ margin: "7px 0" }}>{entry.target}</p>
                  <p style={styles.muted}>
                    Actor: {entry.actor} · {entry.previousValue} →{" "}
                    {entry.newValue}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

const tableHeader = {
  textAlign: "left",
  padding: "11px 10px",
  borderBottom: "1px solid #e3e8f0",
  color: "#64748b",
  fontWeight: 600,
};

const tableCell = {
  textAlign: "left",
  padding: "12px 10px",
  borderBottom: "1px solid #edf0f5",
};
