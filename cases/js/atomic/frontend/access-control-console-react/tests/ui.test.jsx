import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

describe("Access Control Console", () => {
  beforeEach(() => {
    render(<App />);
  });

  afterEach(() => {
    cleanup();
  });

  it("renders the access-management console and its sections", () => {
    expect(screen.getByTestId("access-control-console")).toBeInTheDocument();

    expect(screen.getByTestId("access-matrix")).toBeInTheDocument();
    expect(screen.getByTestId("user-list")).toBeInTheDocument();
    expect(screen.getByTestId("policy-simulator")).toBeInTheDocument();
    expect(screen.getByTestId("change-review")).toBeInTheDocument();
    expect(screen.getByTestId("audit-log")).toBeInTheDocument();
  });

  it("displays the demo roles, resources, actions, and users", () => {
    expect(screen.getByTestId("role-selector")).toHaveValue("editor");
    expect(screen.getByTestId("resource-selector")).toHaveValue("projects");
    expect(screen.getByTestId("permission-action")).toHaveValue("View");

    const userList = screen.getByTestId("user-list");

    expect(within(userList).getByText("Alice Johnson")).toBeInTheDocument();
    expect(within(userList).getByText("Ben Carter")).toBeInTheDocument();
    expect(within(userList).getByText("Cara Williams")).toBeInTheDocument();
  });

  it("shows inherited permissions in the access matrix", () => {
    const matrix = screen.getByTestId("access-matrix");

    expect(within(matrix).getByText(/Project Alpha/)).toBeInTheDocument();
    expect(within(matrix).getByText("Project Beta")).toBeInTheDocument();
    expect(within(matrix).getAllByText(/ALLOW/).length).toBeGreaterThan(0);
  });

  it("updates the matrix when the selected role changes", () => {
    fireEvent.change(screen.getByTestId("role-selector"), {
      target: { value: "viewer" },
    });

    const matrix = screen.getByTestId("access-matrix");

    expect(within(matrix).getByText(/Project Alpha/)).toBeInTheDocument();
    expect(within(matrix).getAllByText(/ALLOW/).length).toBeGreaterThan(0);
  });

  it("stages permission changes without applying them immediately", () => {
    fireEvent.change(screen.getByTestId("resource-selector"), {
      target: { value: "billing" },
    });

    fireEvent.change(screen.getByTestId("permission-action"), {
      target: { value: "Delete" },
    });

    fireEvent.change(screen.getByTestId("permission-decision"), {
      target: { value: "allow" },
    });

    fireEvent.click(screen.getByTestId("stage-permission"));

    expect(screen.getByTestId("change-review")).toHaveTextContent("Editor");
    expect(screen.getByTestId("change-review")).toHaveTextContent("Billing");
    expect(screen.getAllByTestId("pending-change")).toHaveLength(1);

    expect(screen.getByTestId("audit-log")).toHaveTextContent(
      "No changes have been applied yet.",
    );
  });

  it("applies staged permission changes and records an audit entry", () => {
    fireEvent.change(screen.getByTestId("resource-selector"), {
      target: { value: "billing" },
    });

    fireEvent.change(screen.getByTestId("permission-action"), {
      target: { value: "View" },
    });

    fireEvent.change(screen.getByTestId("permission-decision"), {
      target: { value: "allow" },
    });

    fireEvent.click(screen.getByTestId("stage-permission"));
    fireEvent.click(screen.getByTestId("apply-changes"));

    expect(screen.queryAllByTestId("pending-change")).toHaveLength(0);
    expect(screen.getByTestId("audit-log")).toHaveTextContent(
      "Permission changed",
    );
    expect(screen.getByTestId("audit-log")).toHaveTextContent("Admin");
  });

  it("discards staged changes without applying them", () => {
    fireEvent.change(screen.getByTestId("resource-selector"), {
      target: { value: "billing" },
    });

    fireEvent.change(screen.getByTestId("permission-action"), {
      target: { value: "View" },
    });

    fireEvent.change(screen.getByTestId("permission-decision"), {
      target: { value: "allow" },
    });

    fireEvent.click(screen.getByTestId("stage-permission"));
    fireEvent.click(screen.getByTestId("discard-changes"));

    expect(screen.queryAllByTestId("pending-change")).toHaveLength(0);
    expect(screen.getByTestId("audit-log")).toHaveTextContent(
      "No changes have been applied yet.",
    );
  });

  it("updates an existing staged permission instead of duplicating it", () => {
    fireEvent.change(screen.getByTestId("resource-selector"), {
      target: { value: "billing" },
    });

    fireEvent.change(screen.getByTestId("permission-action"), {
      target: { value: "View" },
    });

    fireEvent.change(screen.getByTestId("permission-decision"), {
      target: { value: "allow" },
    });

    fireEvent.click(screen.getByTestId("stage-permission"));

    fireEvent.change(screen.getByTestId("permission-decision"), {
      target: { value: "deny" },
    });

    fireEvent.click(screen.getByTestId("stage-permission"));

    expect(screen.getAllByTestId("pending-change")).toHaveLength(1);
    expect(screen.getByTestId("change-review")).toHaveTextContent("deny");
  });

  it("stages and applies a user-role assignment", () => {
    fireEvent.change(screen.getByTestId("user-role-selector"), {
      target: { value: "ben" },
    });

    fireEvent.change(screen.getByTestId("assignment-role"), {
      target: { value: "viewer" },
    });

    fireEvent.change(screen.getByTestId("assignment-operation"), {
      target: { value: "add" },
    });

    fireEvent.click(screen.getByTestId("stage-assignment"));

    expect(screen.getByTestId("change-review")).toHaveTextContent("Ben Carter");

    fireEvent.click(screen.getByTestId("apply-changes"));

    const ben = screen
      .getAllByTestId("user-item")
      .find((item) => within(item).queryByText("Ben Carter"));

    expect(ben).toBeInTheDocument();
    expect(within(ben).getByText("Editor")).toBeInTheDocument();
    expect(within(ben).getByText("Viewer")).toBeInTheDocument();
  });

  it("prevents duplicate role assignments", () => {
    fireEvent.change(screen.getByTestId("user-role-selector"), {
      target: { value: "alice" },
    });

    fireEvent.change(screen.getByTestId("assignment-role"), {
      target: { value: "admin" },
    });

    fireEvent.click(screen.getByTestId("stage-assignment"));

    expect(screen.queryAllByTestId("pending-change")).toHaveLength(0);
    expect(screen.getByRole("status")).toHaveTextContent(
      "already has that role",
    );
  });

  it("simulates inherited access for a user", () => {
    fireEvent.change(screen.getByTestId("simulation-user"), {
      target: { value: "ben" },
    });

    fireEvent.change(screen.getByTestId("simulation-resource"), {
      target: { value: "project-alpha" },
    });

    fireEvent.change(screen.getByTestId("simulation-action"), {
      target: { value: "View" },
    });

    fireEvent.click(screen.getByTestId("simulate-policy"));

    expect(screen.getByTestId("simulation-result")).toHaveTextContent("ALLOW");
    expect(screen.getByTestId("simulation-result")).toHaveTextContent(
      "Projects",
    );
    expect(screen.getByTestId("simulation-result")).toHaveTextContent(
      "inherited",
    );
  });

  it("denies access when no assigned role grants the action", () => {
    fireEvent.change(screen.getByTestId("simulation-user"), {
      target: { value: "cara" },
    });

    fireEvent.change(screen.getByTestId("simulation-resource"), {
      target: { value: "billing" },
    });

    fireEvent.change(screen.getByTestId("simulation-action"), {
      target: { value: "Delete" },
    });

    fireEvent.click(screen.getByTestId("simulate-policy"));

    expect(screen.getByTestId("simulation-result")).toHaveTextContent("DENY");
  });

  it("applies deny-overrides when a user has multiple roles", () => {
    // Stage an explicit child-level deny for Viewer.
    fireEvent.change(screen.getByTestId("role-selector"), {
      target: { value: "viewer" },
    });

    fireEvent.change(screen.getByTestId("resource-selector"), {
      target: { value: "project-alpha" },
    });

    fireEvent.change(screen.getByTestId("permission-action"), {
      target: { value: "View" },
    });

    fireEvent.change(screen.getByTestId("permission-decision"), {
      target: { value: "deny" },
    });

    fireEvent.click(screen.getByTestId("stage-permission"));

    // Assign Viewer to Ben, who already has Editor.
    fireEvent.change(screen.getByTestId("user-role-selector"), {
      target: { value: "ben" },
    });

    fireEvent.change(screen.getByTestId("assignment-role"), {
      target: { value: "viewer" },
    });

    fireEvent.change(screen.getByTestId("assignment-operation"), {
      target: { value: "add" },
    });

    fireEvent.click(screen.getByTestId("stage-assignment"));
    fireEvent.click(screen.getByTestId("apply-changes"));

    fireEvent.change(screen.getByTestId("simulation-user"), {
      target: { value: "ben" },
    });

    fireEvent.change(screen.getByTestId("simulation-resource"), {
      target: { value: "project-alpha" },
    });

    fireEvent.change(screen.getByTestId("simulation-action"), {
      target: { value: "View" },
    });

    fireEvent.click(screen.getByTestId("simulate-policy"));

    expect(screen.getByTestId("simulation-result")).toHaveTextContent("DENY");
    expect(screen.getByTestId("simulation-result")).toHaveTextContent(
      "Deny takes precedence",
    );
  });

  it("does not apply a staged change when another change is discarded", () => {
    fireEvent.change(screen.getByTestId("resource-selector"), {
      target: { value: "billing" },
    });

    fireEvent.change(screen.getByTestId("permission-action"), {
      target: { value: "View" },
    });

    fireEvent.change(screen.getByTestId("permission-decision"), {
      target: { value: "allow" },
    });

    fireEvent.click(screen.getByTestId("stage-permission"));
    fireEvent.click(screen.getByTestId("discard-changes"));

    fireEvent.change(screen.getByTestId("simulation-user"), {
      target: { value: "ben" },
    });

    fireEvent.change(screen.getByTestId("simulation-resource"), {
      target: { value: "billing" },
    });

    fireEvent.change(screen.getByTestId("simulation-action"), {
      target: { value: "View" },
    });

    fireEvent.click(screen.getByTestId("simulate-policy"));

    expect(screen.getByTestId("simulation-result")).toHaveTextContent("DENY");
  });

  it("records assignment changes in the audit log", () => {
    fireEvent.change(screen.getByTestId("user-role-selector"), {
      target: { value: "ben" },
    });

    fireEvent.change(screen.getByTestId("assignment-role"), {
      target: { value: "viewer" },
    });

    fireEvent.click(screen.getByTestId("stage-assignment"));
    fireEvent.click(screen.getByTestId("apply-changes"));

    const auditLog = screen.getByTestId("audit-log");

    expect(auditLog).toHaveTextContent("Role assigned");
    expect(auditLog).toHaveTextContent("Ben Carter");
    expect(auditLog).toHaveTextContent("Viewer");
  });
});
