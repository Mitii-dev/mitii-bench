import React, { useMemo, useState } from "react";

const RESOURCES = [
  { id: "projects", label: "Projects" },
  { id: "reports", label: "Reports" },
  { id: "billing", label: "Billing" },
];

const ACTIONS = [
  { id: "view", label: "View" },
  { id: "create", label: "Create" },
  { id: "edit", label: "Edit" },
  { id: "delete", label: "Delete" },
  { id: "export", label: "Export" },
];

const ROLE_DEFINITIONS = {
  viewer: {
    id: "viewer",
    name: "Viewer",
    parentRoleIds: [],
    overrides: {
      "projects.view": "allow",
      "reports.view": "allow",
      "billing.view": "deny",
    },
  },
  editor: {
    id: "editor",
    name: "Editor",
    parentRoleIds: ["viewer"],
    overrides: {
      "projects.create": "allow",
      "projects.edit": "allow",
      "reports.edit": "allow",
      "reports.export": "deny",
    },
  },
  auditor: {
    id: "auditor",
    name: "Auditor",
    parentRoleIds: ["viewer"],
    overrides: {
      "projects.edit": "deny",
      "reports.export": "allow",
      "billing.view": "allow",
      "billing.export": "allow",
    },
  },
  manager: {
    id: "manager",
    name: "Manager",
    parentRoleIds: ["editor", "auditor"],
    overrides: {},
  },
  admin: {
    id: "admin",
    name: "Admin",
    parentRoleIds: ["manager"],
    overrides: {
      "projects.delete": "allow",
      "reports.delete": "allow",
      "billing.delete": "allow",
    },
  },
};

const INITIAL_ROLES = Object.fromEntries(
  Object.entries(ROLE_DEFINITIONS).map(([id, role]) => [
    id,
    {
      ...role,
      parentRoleIds: [...role.parentRoleIds],
      overrides: { ...role.overrides },
    },
  ]),
);

function permissionKey(resourceId, actionId) {
  return `${resourceId}.${actionId}`;
}

function resolvePermission(roles, roleId, resourceId, actionId, visited = []) {
  const role = roles[roleId];
  const key = permissionKey(resourceId, actionId);

  if (!role) {
    return {
      value: "deny",
      source: "default",
      conflict: false,
    };
  }

  if (visited.includes(roleId)) {
    return {
      value: "deny",
      source: "cycle",
      conflict: true,
    };
  }

  const localOverride = role.overrides[key];

  if (localOverride === "allow" || localOverride === "deny") {
    return {
      value: localOverride,
      source: "override",
      conflict: false,
    };
  }

  if (role.parentRoleIds.length === 0) {
    return {
      value: "deny",
      source: "default",
      conflict: false,
    };
  }

  const nextVisited = [...visited, roleId];
  const inherited = role.parentRoleIds.map((parentRoleId) =>
    resolvePermission(roles, parentRoleId, resourceId, actionId, nextVisited),
  );

  const inheritedValues = new Set(inherited.map((item) => item.value));
  const conflict = inheritedValues.size > 1;

  if (conflict) {
    return {
      value: "deny",
      source: "conflict",
      conflict: true,
    };
  }

  return {
    value: inherited[0]?.value ?? "deny",
    source: "inherited",
    conflict: inherited.some((item) => item.conflict),
  };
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
    maxWidth: 1180,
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
  heading: {
    fontSize: 30,
    lineHeight: 1.2,
    margin: "0 0 8px",
  },
  subtitle: {
    color: "#64748b",
    margin: 0,
    lineHeight: 1.6,
  },
  panel: {
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: 14,
    padding: 20,
    marginBottom: 18,
    boxShadow: "0 4px 18px rgba(15, 23, 42, 0.04)",
  },
  toolbar: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "end",
    justifyContent: "space-between",
    gap: 16,
  },
  field: {
    display: "grid",
    gap: 7,
    minWidth: 220,
  },
  label: {
    color: "#475569",
    fontSize: 13,
    fontWeight: 700,
  },
  select: {
    border: "1px solid #cbd5e1",
    borderRadius: 8,
    background: "#ffffff",
    color: "#172033",
    padding: "9px 11px",
    fontSize: 14,
  },
  button: {
    border: "1px solid #cbd5e1",
    borderRadius: 8,
    background: "#ffffff",
    color: "#334155",
    padding: "10px 14px",
    fontSize: 13,
    fontWeight: 700,
    cursor: "pointer",
  },
  parentText: {
    margin: "14px 0 0",
    color: "#64748b",
    fontSize: 13,
  },
  tableWrap: {
    overflowX: "auto",
  },
  table: {
    width: "100%",
    borderCollapse: "separate",
    borderSpacing: 0,
    minWidth: 850,
  },
  th: {
    textAlign: "left",
    padding: "12px 10px",
    color: "#64748b",
    background: "#f8fafc",
    borderBottom: "1px solid #e2e8f0",
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: "0.04em",
  },
  td: {
    padding: "12px 10px",
    borderBottom: "1px solid #edf0f5",
    verticalAlign: "middle",
  },
  resourceCell: {
    fontWeight: 700,
    color: "#334155",
    background: "#fbfcfe",
  },
  actionName: {
    display: "block",
    fontSize: 13,
    fontWeight: 700,
    marginBottom: 7,
  },
  effective: {
    display: "inline-flex",
    alignItems: "center",
    borderRadius: 999,
    padding: "3px 8px",
    fontSize: 11,
    fontWeight: 800,
    textTransform: "uppercase",
    letterSpacing: "0.03em",
  },
  allow: {
    color: "#166534",
    background: "#dcfce7",
  },
  deny: {
    color: "#991b1b",
    background: "#fee2e2",
  },
  source: {
    color: "#64748b",
    fontSize: 11,
    marginTop: 5,
  },
  conflict: {
    color: "#92400e",
    background: "#fef3c7",
    borderRadius: 6,
    padding: "3px 6px",
    display: "inline-block",
    fontSize: 11,
    fontWeight: 700,
    marginTop: 5,
  },
  status: {
    minHeight: 22,
    color: "#475569",
    fontSize: 13,
    marginTop: 12,
  },
  legend: {
    display: "flex",
    flexWrap: "wrap",
    gap: 14,
    color: "#64748b",
    fontSize: 12,
    marginTop: 16,
  },
};

function getSourceLabel(result) {
  if (result.source === "override") return "Local override";
  if (result.source === "conflict") return "Inherited conflict";
  if (result.source === "inherited") return "Inherited";
  return "Default";
}

export function App() {
  const [roles, setRoles] = useState(INITIAL_ROLES);
  const [selectedRoleId, setSelectedRoleId] = useState("manager");
  const [status, setStatus] = useState(
    "Manager inherits from Editor and Auditor. Conflicting inherited permissions are denied.",
  );

  const selectedRole = roles[selectedRoleId];

  const parentNames = useMemo(
    () =>
      selectedRole.parentRoleIds.length
        ? selectedRole.parentRoleIds
            .map((parentId) => roles[parentId]?.name)
            .filter(Boolean)
            .join(", ")
        : "None",
    [roles, selectedRole.parentRoleIds],
  );

  function updateOverride(resourceId, actionId, value) {
    const key = permissionKey(resourceId, actionId);

    setRoles((currentRoles) => {
      const currentRole = currentRoles[selectedRoleId];
      const nextOverrides = { ...currentRole.overrides };

      if (value === "inherit") {
        delete nextOverrides[key];
      } else {
        nextOverrides[key] = value;
      }

      return {
        ...currentRoles,
        [selectedRoleId]: {
          ...currentRole,
          overrides: nextOverrides,
        },
      };
    });

    const resourceName = RESOURCES.find(
      (resource) => resource.id === resourceId,
    )?.label;
    const actionName = ACTIONS.find((action) => action.id === actionId)?.label;

    setStatus(
      `${selectedRole.name}: ${resourceName} ${actionName} set to ${
        value === "inherit" ? "inherit" : value
      }.`,
    );
  }

  function resetRoleOverrides() {
    setRoles((currentRoles) => ({
      ...currentRoles,
      [selectedRoleId]: {
        ...currentRoles[selectedRoleId],
        overrides: {},
      },
    }));

    setStatus(`All local overrides for ${selectedRole.name} have been reset.`);
  }

  return (
    <main style={styles.page}>
      <div style={styles.container}>
        <header style={styles.header}>
          <div style={styles.eyebrow}>Workspace administration</div>
          <h1 style={styles.heading}>Permission Matrix</h1>
          <p style={styles.subtitle}>
            Review inherited access, resolve conflicts, and manage role-level
            permission overrides.
          </p>
        </header>

        <section style={styles.panel} aria-label="Role configuration">
          <div style={styles.toolbar}>
            <div style={styles.field}>
              <label style={styles.label} htmlFor="role-selector">
                Selected role
              </label>
              <select
                id="role-selector"
                data-testid="role-selector"
                style={styles.select}
                value={selectedRoleId}
                onChange={(event) => {
                  setSelectedRoleId(event.target.value);
                  setStatus(
                    `Showing permissions for ${roles[event.target.value].name}.`,
                  );
                }}
              >
                {Object.values(roles).map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              data-testid="reset-role-overrides"
              style={styles.button}
              onClick={resetRoleOverrides}
            >
              Reset role overrides
            </button>
          </div>

          <p style={styles.parentText} data-testid="role-parents">
            <strong>Inherits from:</strong> {parentNames}
          </p>
        </section>

        <section style={styles.panel} aria-label="Permission matrix">
          <div style={styles.tableWrap}>
            <table style={styles.table} data-testid="permission-matrix">
              <thead>
                <tr>
                  <th style={styles.th} scope="col">
                    Resource
                  </th>
                  <th style={styles.th} scope="col">
                    Action
                  </th>
                  <th style={styles.th} scope="col">
                    Effective permission
                  </th>
                  <th style={styles.th} scope="col">
                    Local override
                  </th>
                </tr>
              </thead>
              <tbody>
                {RESOURCES.map((resource) =>
                  ACTIONS.map((action, actionIndex) => {
                    const result = resolvePermission(
                      roles,
                      selectedRoleId,
                      resource.id,
                      action.id,
                    );
                    const key = permissionKey(resource.id, action.id);
                    const localValue = selectedRole.overrides[key] ?? "inherit";

                    return (
                      <tr
                        key={`${resource.id}-${action.id}`}
                        data-testid={`permission-cell-${selectedRoleId}-${resource.id}-${action.id}`}
                      >
                        {actionIndex === 0 && (
                          <th
                            scope="rowgroup"
                            rowSpan={ACTIONS.length}
                            style={{
                              ...styles.td,
                              ...styles.resourceCell,
                            }}
                          >
                            {resource.label}
                          </th>
                        )}

                        <td style={styles.td}>
                          <span style={styles.actionName}>{action.label}</span>
                        </td>

                        <td style={styles.td}>
                          <span
                            data-testid={`permission-effective-${selectedRoleId}-${resource.id}-${action.id}`}
                            style={{
                              ...styles.effective,
                              ...(result.value === "allow"
                                ? styles.allow
                                : styles.deny),
                            }}
                          >
                            {result.value === "allow" ? "Allowed" : "Denied"}
                          </span>

                          <div style={styles.source}>
                            {getSourceLabel(result)}
                          </div>

                          {result.conflict && (
                            <div
                              data-testid={`permission-conflict-${selectedRoleId}-${resource.id}-${action.id}`}
                              style={styles.conflict}
                              role="note"
                            >
                              Conflict — Deny wins
                            </div>
                          )}
                        </td>

                        <td style={styles.td}>
                          <label
                            htmlFor={`permission-override-${selectedRoleId}-${resource.id}-${action.id}`}
                            style={{ ...styles.label, display: "none" }}
                          >
                            {selectedRole.name} {resource.label} {action.label}{" "}
                            override
                          </label>
                          <select
                            id={`permission-override-${selectedRoleId}-${resource.id}-${action.id}`}
                            data-testid={`permission-override-${selectedRoleId}-${resource.id}-${action.id}`}
                            aria-label={`${selectedRole.name} ${resource.label} ${action.label} override`}
                            style={styles.select}
                            value={localValue}
                            onChange={(event) =>
                              updateOverride(
                                resource.id,
                                action.id,
                                event.target.value,
                              )
                            }
                          >
                            <option value="inherit">Inherit</option>
                            <option value="allow">Allow</option>
                            <option value="deny">Deny</option>
                          </select>
                        </td>
                      </tr>
                    );
                  }),
                )}
              </tbody>
            </table>
          </div>

          <div style={styles.legend}>
            <span>Inherited permissions follow parent roles.</span>
            <span>Local overrides take precedence.</span>
            <span>Conflicting inherited values resolve to Deny.</span>
          </div>

          <p
            data-testid="permission-status"
            role="status"
            aria-live="polite"
            style={styles.status}
          >
            {status}
          </p>
        </section>
      </div>
    </main>
  );
}
