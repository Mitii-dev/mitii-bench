import { describe, expect, it } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { App, evaluatePolicy } from "../src/App.jsx";

describe("RBAC Policy Simulator", () => {
  it("renders the simulator and evaluation controls", () => {
    render(<App />);

    expect(screen.getByTestId("rbac-simulator")).toBeInTheDocument();
    expect(screen.getByTestId("user-select")).toBeInTheDocument();
    expect(screen.getByTestId("resource-select")).toBeInTheDocument();
    expect(screen.getByTestId("action-select")).toBeInTheDocument();
    expect(screen.getByTestId("evaluate-button")).toBeInTheDocument();
    expect(screen.getByTestId("role-assignment")).toBeInTheDocument();
  });

  it("does not show a decision before evaluation", () => {
    render(<App />);

    expect(screen.getByTestId("decision-empty")).toBeInTheDocument();
    expect(screen.queryByTestId("decision-result")).not.toBeInTheDocument();
  });

  it("allows an action granted by an assigned role", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("evaluate-button"));

    expect(screen.getByTestId("decision-result")).toHaveTextContent("ALLOW");
    expect(screen.getByTestId("decision-explanation")).toHaveTextContent(
      "Editor",
    );
  });

  it("denies access when no assigned role grants the action", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("user-select"), {
      target: { value: "bob" },
    });
    fireEvent.change(screen.getByTestId("resource-select"), {
      target: { value: "reports" },
    });
    fireEvent.change(screen.getByTestId("action-select"), {
      target: { value: "create" },
    });
    fireEvent.click(screen.getByTestId("evaluate-button"));

    expect(screen.getByTestId("decision-result")).toHaveTextContent("DENY");
    expect(screen.getByTestId("decision-explanation")).toHaveTextContent(
      "default",
    );
  });

  it("applies explicit DENY precedence over an ALLOW", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("user-select"), {
      target: { value: "dana" },
    });
    fireEvent.change(screen.getByTestId("action-select"), {
      target: { value: "delete" },
    });
    fireEvent.click(screen.getByTestId("evaluate-button"));

    expect(screen.getByTestId("decision-result")).toHaveTextContent("DENY");
    expect(screen.getByTestId("decision-explanation")).toHaveTextContent(
      "Restricted",
    );
    expect(screen.getByTestId("decision-explanation")).toHaveTextContent(
      "overrides",
    );
  });

  it("supports multiple assigned roles", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("evaluate-button"));

    expect(screen.getByTestId("decision-result")).toHaveTextContent("ALLOW");
    expect(screen.getByTestId("decision-explanation")).toHaveTextContent(
      "Editor",
    );
  });

  it("allows changing role assignments", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("user-select"), {
      target: { value: "charlie" },
    });

    fireEvent.click(screen.getByRole("checkbox", { name: "Editor" }));

    fireEvent.change(screen.getByTestId("action-select"), {
      target: { value: "create" },
    });
    fireEvent.click(screen.getByTestId("evaluate-button"));

    expect(screen.getByTestId("decision-result")).toHaveTextContent("ALLOW");
  });

  it("clears the previous decision when the evaluation context changes", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("evaluate-button"));
    expect(screen.getByTestId("decision-result")).toBeInTheDocument();

    fireEvent.change(screen.getByTestId("action-select"), {
      target: { value: "delete" },
    });

    expect(screen.queryByTestId("decision-result")).not.toBeInTheDocument();
  });

  it("supports wildcard ALLOW rules", () => {
    const result = evaluatePolicy(["Admin"], "users", "delete");

    expect(result.decision).toBe("ALLOW");
    expect(result.matchedRole).toBe("Admin");
  });

  it("returns default DENY when no roles are assigned", () => {
    const result = evaluatePolicy([], "documents", "read");

    expect(result.decision).toBe("DENY");
    expect(result.reason).toContain("default");
  });

  it("returns an explanation identifying the matching DENY role", () => {
    const result = evaluatePolicy(
      ["Editor", "Restricted"],
      "documents",
      "delete",
    );

    expect(result.decision).toBe("DENY");
    expect(result.matchedRole).toBe("Restricted");
    expect(result.matchedEffect).toBe("DENY");
    expect(result.reason).toContain("documents:delete");
  });
});
