import React from "react";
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

function clickFeature(featureId) {
  fireEvent.click(screen.getByTestId(`feature-toggle-${featureId}`));
}

function expectEnabled(featureId) {
  expect(screen.getByTestId(`feature-status-${featureId}`)).toHaveTextContent(
    "Enabled",
  );
}

function expectBlocked(featureId) {
  expect(screen.getByTestId(`feature-status-${featureId}`)).toHaveTextContent(
    "Blocked",
  );
}

describe("Feature Dependency Resolver", () => {
  it("renders the feature list and dependency graph", () => {
    setup();

    expect(screen.getByTestId("feature-list")).toBeInTheDocument();
    expect(screen.getByTestId("dependency-graph")).toBeInTheDocument();

    expect(
      screen.getByTestId("feature-card-workspace-core"),
    ).toBeInTheDocument();

    expect(
      screen.getByTestId("feature-card-scheduled-export"),
    ).toBeInTheDocument();
  });

  it("starts with Workspace Core enabled and other features disabled or blocked", () => {
    setup();

    expectEnabled("workspace-core");

    expect(
      screen.getByTestId("feature-status-user-directory"),
    ).toHaveTextContent("Disabled");

    expect(
      screen.getByTestId("feature-status-workflow-engine"),
    ).toHaveTextContent("Cycle detected");
  });

  it("enables a feature when all its dependencies are satisfied", () => {
    setup();

    clickFeature("user-directory");
    expectEnabled("user-directory");

    clickFeature("audit-trail");
    expectEnabled("audit-trail");

    clickFeature("reporting");
    expectEnabled("reporting");

    clickFeature("scheduled-export");
    expectEnabled("scheduled-export");
  });

  it("rejects enabling a feature when a dependency is disabled", () => {
    setup();

    clickFeature("reporting");

    expectBlocked("reporting");

    expect(screen.getByTestId("feature-status-message")).toHaveTextContent(
      /cannot enable reporting/i,
    );

    expect(screen.getByTestId("feature-reason-reporting")).toHaveTextContent(
      /requires user directory/i,
    );
  });

  it("explains blocked features through their dependency chain", () => {
    setup();

    clickFeature("scheduled-export");

    expectBlocked("scheduled-export");

    expect(
      screen.getByTestId("feature-reason-scheduled-export"),
    ).toHaveTextContent(/scheduled export requires reporting/i);

    expect(
      screen.getByTestId("feature-reason-scheduled-export"),
    ).toHaveTextContent(/user directory/i);
  });

  it("enables features with multiple dependencies only after both are enabled", () => {
    setup();

    clickFeature("user-directory");
    clickFeature("team-workspaces");

    expectEnabled("team-workspaces");

    clickFeature("billing-center");

    expectBlocked("billing-center");

    clickFeature("audit-trail");
    clickFeature("billing-center");

    expectEnabled("billing-center");
  });

  it("detects and explains circular dependencies", () => {
    setup();

    expect(
      screen.getByTestId("feature-status-workflow-engine"),
    ).toHaveTextContent("Cycle detected");

    expect(screen.getByTestId("feature-status-automation")).toHaveTextContent(
      "Cycle detected",
    );

    expect(
      screen.getByTestId("feature-cycle-workflow-engine"),
    ).toHaveTextContent("Workflow Engine → Automation → Workflow Engine");

    expect(screen.getByTestId("feature-cycle-automation")).toHaveTextContent(
      "Automation → Workflow Engine → Automation",
    );
  });

  it("rejects attempts to enable features participating in a cycle", () => {
    setup();

    clickFeature("workflow-engine");

    expect(
      screen.getByTestId("feature-status-workflow-engine"),
    ).toHaveTextContent("Cycle detected");

    expect(screen.getByTestId("feature-status-message")).toHaveTextContent(
      /circular dependency detected/i,
    );

    clickFeature("automation");

    expect(screen.getByTestId("feature-status-automation")).toHaveTextContent(
      "Cycle detected",
    );

    expect(screen.getByTestId("feature-status-message")).toHaveTextContent(
      /circular dependency detected/i,
    );
  });

  it("does not allow disabling a dependency used by an enabled feature", () => {
    setup();

    clickFeature("user-directory");

    expectEnabled("user-directory");

    clickFeature("workspace-core");

    expectEnabled("workspace-core");

    expect(screen.getByTestId("feature-status-message")).toHaveTextContent(
      /cannot disable workspace core/i,
    );

    expect(screen.getByTestId("feature-status-message")).toHaveTextContent(
      /user directory/i,
    );
  });

  it("allows disabling a feature when no enabled feature depends on it", () => {
    setup();

    clickFeature("user-directory");
    expectEnabled("user-directory");

    clickFeature("user-directory");

    expect(
      screen.getByTestId("feature-status-user-directory"),
    ).toHaveTextContent("Disabled");
  });

  it("prevents disabling an enabled feature required by another enabled feature", () => {
    setup();

    clickFeature("user-directory");
    clickFeature("audit-trail");
    clickFeature("reporting");

    expectEnabled("reporting");

    clickFeature("user-directory");

    expectEnabled("user-directory");

    expect(screen.getByTestId("feature-status-message")).toHaveTextContent(
      /cannot disable user directory/i,
    );

    expect(screen.getByTestId("feature-status-message")).toHaveTextContent(
      /reporting/i,
    );
  });

  it("updates feature status after successful operations", () => {
    setup();

    clickFeature("user-directory");

    expectEnabled("user-directory");

    expect(screen.getByTestId("feature-status-message")).toHaveTextContent(
      /user directory has been enabled/i,
    );

    clickFeature("user-directory");

    expect(
      screen.getByTestId("feature-status-user-directory"),
    ).toHaveTextContent("Disabled");

    expect(screen.getByTestId("feature-status-message")).toHaveTextContent(
      /user directory has been disabled/i,
    );
  });

  it("shows direct dependencies for each feature", () => {
    setup();

    expect(
      screen.getByTestId("feature-dependencies-reporting"),
    ).toHaveTextContent("User Directory, Audit Trail");

    expect(
      screen.getByTestId("feature-dependencies-billing-center"),
    ).toHaveTextContent("Team Workspaces, Audit Trail");
  });

  it("does not enable a feature when a transitive dependency is blocked", () => {
    setup();

    clickFeature("scheduled-export");

    expect(
      screen.getByTestId("feature-status-scheduled-export"),
    ).toHaveTextContent("Blocked");

    expect(screen.getByTestId("feature-status-reporting")).toHaveTextContent(
      "Blocked",
    );
    expect(
      screen.getByTestId("feature-status-user-directory"),
    ).toHaveTextContent("Disabled");
  });
});
