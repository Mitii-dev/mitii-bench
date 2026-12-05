import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { App } from "../src/App.jsx";

afterEach(() => {
  cleanup();
});

function setup() {
  render(<App />);
}

function selectRole(roleId) {
  fireEvent.change(screen.getByTestId("role-selector"), {
    target: { value: roleId },
  });
}

function setOverride(roleId, resourceId, actionId, value) {
  fireEvent.change(
    screen.getByTestId(
      `permission-override-${roleId}-${resourceId}-${actionId}`,
    ),
    { target: { value } },
  );
}

function effectivePermission(roleId, resourceId, actionId) {
  return screen.getByTestId(
    `permission-effective-${roleId}-${resourceId}-${actionId}`,
  );
}

describe("Permission Matrix Editor", () => {
  it("renders the role selector and resource/action matrix", () => {
    setup();

    expect(screen.getByTestId("role-selector")).toBeInTheDocument();
    expect(screen.getByTestId("permission-matrix")).toBeInTheDocument();
    expect(
      screen.getByTestId("permission-cell-manager-projects-view"),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("permission-cell-manager-billing-export"),
    ).toBeInTheDocument();
  });

  it("shows the selected role's parent roles", () => {
    setup();

    expect(screen.getByTestId("role-parents")).toHaveTextContent(
      "Editor, Auditor",
    );

    selectRole("admin");

    expect(screen.getByTestId("role-parents")).toHaveTextContent("Manager");
  });

  it("inherits permissions from a single parent", () => {
    setup();
    selectRole("editor");

    expect(effectivePermission("editor", "projects", "view")).toHaveTextContent(
      "Allowed",
    );
    expect(effectivePermission("editor", "reports", "view")).toHaveTextContent(
      "Allowed",
    );
  });

  it("resolves conflicting parent permissions using deny precedence", () => {
    setup();

    expect(
      effectivePermission("manager", "projects", "edit"),
    ).toHaveTextContent("Denied");

    expect(
      screen.getByTestId("permission-conflict-manager-projects-edit"),
    ).toHaveTextContent(/deny wins/i);

    expect(
      screen.getByTestId("permission-conflict-manager-reports-export"),
    ).toBeInTheDocument();

    expect(
      screen.getByTestId("permission-conflict-manager-billing-view"),
    ).toBeInTheDocument();
  });

  it("allows a local override to resolve an inherited conflict", () => {
    setup();

    setOverride("manager", "projects", "edit", "allow");

    expect(
      effectivePermission("manager", "projects", "edit"),
    ).toHaveTextContent("Allowed");

    expect(
      screen.queryByTestId("permission-conflict-manager-projects-edit"),
    ).not.toBeInTheDocument();

    expect(
      screen.getByTestId("permission-override-manager-projects-edit"),
    ).toHaveValue("allow");
  });

  it("allows an explicit deny to override inherited access", () => {
    setup();

    setOverride("manager", "projects", "view", "deny");

    expect(
      effectivePermission("manager", "projects", "view"),
    ).toHaveTextContent("Denied");

    expect(
      screen.getByTestId("permission-override-manager-projects-view"),
    ).toHaveValue("deny");
  });

  it("removes a local override when Inherit is selected", () => {
    setup();

    setOverride("manager", "projects", "edit", "allow");
    setOverride("manager", "projects", "edit", "inherit");

    expect(
      effectivePermission("manager", "projects", "edit"),
    ).toHaveTextContent("Denied");

    expect(
      screen.getByTestId("permission-conflict-manager-projects-edit"),
    ).toBeInTheDocument();

    expect(
      screen.getByTestId("permission-override-manager-projects-edit"),
    ).toHaveValue("inherit");
  });

  it("updates descendant permissions when an ancestor override changes", () => {
    setup();

    expect(
      effectivePermission("manager", "projects", "view"),
    ).toHaveTextContent("Allowed");

    selectRole("viewer");
    setOverride("viewer", "projects", "view", "deny");

    selectRole("manager");

    expect(
      effectivePermission("manager", "projects", "view"),
    ).toHaveTextContent("Denied");
  });

  it("resets all local overrides for the selected role", () => {
    setup();

    setOverride("manager", "projects", "edit", "allow");
    setOverride("manager", "reports", "export", "allow");

    fireEvent.click(screen.getByTestId("reset-role-overrides"));

    expect(
      screen.getByTestId("permission-override-manager-projects-edit"),
    ).toHaveValue("inherit");

    expect(
      screen.getByTestId("permission-override-manager-reports-export"),
    ).toHaveValue("inherit");

    expect(
      screen.getByTestId("permission-conflict-manager-projects-edit"),
    ).toBeInTheDocument();

    expect(screen.getByTestId("permission-status")).toHaveTextContent(
      /overrides.*reset/i,
    );
  });

  it("keeps overrides isolated between roles", () => {
    setup();

    setOverride("manager", "projects", "edit", "allow");

    selectRole("editor");

    expect(
      screen.getByTestId("permission-override-editor-projects-edit"),
    ).toHaveValue("allow");

    selectRole("manager");

    expect(
      screen.getByTestId("permission-override-manager-projects-edit"),
    ).toHaveValue("allow");
  });

  it("applies Admin's direct permissions", () => {
    setup();
    selectRole("admin");

    expect(
      effectivePermission("admin", "projects", "delete"),
    ).toHaveTextContent("Allowed");

    expect(effectivePermission("admin", "reports", "delete")).toHaveTextContent(
      "Allowed",
    );

    expect(effectivePermission("admin", "billing", "delete")).toHaveTextContent(
      "Allowed",
    );
  });

  it("announces permission changes", () => {
    setup();

    setOverride("manager", "projects", "view", "deny");

    expect(screen.getByTestId("permission-status")).toHaveTextContent(
      /projects view set to deny/i,
    );
  });
});
