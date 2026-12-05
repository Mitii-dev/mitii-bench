import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("Deployment Console", () => {
  it("renders the deployment console and its main sections", () => {
    render(<App />);

    expect(screen.getByTestId("deployment-console")).toBeInTheDocument();
    expect(screen.getByTestId("deployment-overview")).toBeInTheDocument();
    expect(screen.getByTestId("release-approvals")).toBeInTheDocument();
    expect(screen.getByTestId("health-checks")).toBeInTheDocument();
    expect(screen.getByTestId("rollback-panel")).toBeInTheDocument();
    expect(screen.getByTestId("deployment-history")).toBeInTheDocument();
  });

  it("changes deployment data when the environment changes", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("environment-select"), {
      target: { value: "Staging" },
    });

    expect(screen.getByTestId("deployment-overview")).toHaveTextContent(
      "DEP-205",
    );
    expect(screen.getByTestId("deployment-overview")).toHaveTextContent(
      "Degraded",
    );
    expect(screen.getByTestId("health-checks")).toHaveTextContent("Failed");
    expect(screen.getByTestId("deployment-history")).toHaveTextContent(
      "Staging",
    );
  });

  it("requires all release approvals before starting a production rollout", () => {
    render(<App />);

    const startButton = screen.getByTestId("start-rollout-button");
    expect(startButton).toBeDisabled();

    const approvalButton = screen.getByTestId("approve-release-button");
    fireEvent.click(approvalButton);

    expect(
      screen.queryByTestId("approve-release-button"),
    ).not.toBeInTheDocument();
    expect(startButton).toBeEnabled();
  });

  it("starts a rollout only after approvals and advances progress to completion", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("approve-release-button"));
    fireEvent.click(screen.getByTestId("start-rollout-button"));

    expect(screen.getByTestId("rollout-progress")).toHaveTextContent("0%");
    expect(screen.getByTestId("advance-rollout-button")).toBeEnabled();

    for (let index = 0; index < 4; index += 1) {
      fireEvent.click(screen.getByTestId("advance-rollout-button"));
    }

    expect(screen.getByTestId("rollout-progress")).toHaveTextContent("100%");
    expect(screen.getByTestId("deployment-overview")).toHaveTextContent(
      "Healthy",
    );
    expect(screen.getByTestId("advance-rollout-button")).toBeDisabled();
    expect(screen.getByTestId("deployment-history")).toHaveTextContent(
      "Healthy",
    );

    const checks = within(screen.getByTestId("health-checks")).getAllByTestId(
      "health-check-item",
    );
    expect(checks).toHaveLength(4);
    checks.forEach((check) => {
      expect(check).toHaveTextContent("Passed");
    });
  });

  it("does not allow manual advancement before a rollout starts", () => {
    render(<App />);

    expect(screen.getByTestId("advance-rollout-button")).toBeDisabled();
    expect(screen.getByTestId("rollout-progress")).toHaveTextContent("0%");
  });

  it("automatically advances an active rollout while live updates are enabled", () => {
    vi.useFakeTimers();
    render(<App />);

    fireEvent.click(screen.getByTestId("approve-release-button"));
    fireEvent.click(screen.getByTestId("start-rollout-button"));

    const liveToggle = screen.getByTestId("live-updates-toggle");
    fireEvent.click(liveToggle);

    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(screen.getByTestId("rollout-progress")).toHaveTextContent("25%");

    fireEvent.click(liveToggle);

    act(() => {
      vi.advanceTimersByTime(4000);
    });

    expect(screen.getByTestId("rollout-progress")).toHaveTextContent("25%");
  });

  it("requires a valid reason and exact production deployment ID for rollback", () => {
    render(<App />);

    const rollbackButton = screen.getByTestId("rollback-button");
    const reason = screen.getByTestId("rollback-reason");
    const confirmation = screen.getByTestId("rollback-confirmation");

    expect(rollbackButton).toBeDisabled();

    fireEvent.change(reason, {
      target: { value: "Fix issue" },
    });
    fireEvent.change(confirmation, {
      target: { value: "DEP-204" },
    });
    expect(rollbackButton).toBeDisabled();

    fireEvent.change(reason, {
      target: { value: "Production deployment regression" },
    });
    fireEvent.change(confirmation, {
      target: { value: "DEP-incorrect" },
    });
    expect(rollbackButton).toBeDisabled();

    fireEvent.change(confirmation, {
      target: { value: "DEP-204" },
    });
    expect(rollbackButton).toBeEnabled();
  });

  it("blocks rollback during an active rollout", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("approve-release-button"));
    fireEvent.click(screen.getByTestId("start-rollout-button"));

    fireEvent.change(screen.getByTestId("rollback-reason"), {
      target: { value: "Rollback due to production regression" },
    });
    fireEvent.change(screen.getByTestId("rollback-confirmation"), {
      target: { value: "DEP-204" },
    });

    expect(screen.getByTestId("rollback-button")).toBeDisabled();
  });

  it("rolls back a staging deployment and records the action in history", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("environment-select"), {
      target: { value: "Staging" },
    });

    fireEvent.change(screen.getByTestId("rollback-reason"), {
      target: { value: "Database connectivity regression" },
    });

    const rollbackButton = screen.getByTestId("rollback-button");
    expect(rollbackButton).toBeEnabled();

    fireEvent.click(rollbackButton);

    expect(screen.getByTestId("deployment-overview")).toHaveTextContent(
      "Rolled back",
    );
    expect(screen.getByTestId("deployment-history")).toHaveTextContent(
      "Rolled back",
    );
  });

  it("prevents a second approval from being recorded", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("approve-release-button"));

    expect(
      screen.queryByTestId("approve-release-button"),
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("release-approvals")).toHaveTextContent(
      "2 of 2 required approvals",
    );
  });

  it("renders health check states for the selected environment", () => {
    render(<App />);

    const productionChecks = within(screen.getByTestId("health-checks"));
    expect(productionChecks.getAllByTestId("health-check-item")).toHaveLength(
      4,
    );
    expect(productionChecks.getAllByText("Pending")).toHaveLength(4);

    fireEvent.change(screen.getByTestId("environment-select"), {
      target: { value: "Staging" },
    });

    expect(screen.getByTestId("health-checks")).toHaveTextContent("Failed");
    expect(screen.getByTestId("health-checks")).toHaveTextContent("Passed");
  });

  it("disables live updates when there is no active rollout", () => {
    render(<App />);

    expect(screen.getByTestId("live-updates-toggle")).toBeDisabled();

    fireEvent.click(screen.getByTestId("approve-release-button"));
    fireEvent.click(screen.getByTestId("start-rollout-button"));

    expect(screen.getByTestId("live-updates-toggle")).toBeEnabled();
  });
});
