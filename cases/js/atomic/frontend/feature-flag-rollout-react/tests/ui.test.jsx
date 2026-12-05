import { afterEach, describe, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

afterEach(() => {
  cleanup();
});

describe("feature flag rollout planner", () => {
  it("renders the planner and its initial configuration", () => {
    render(<App />);

    expect(screen.getByTestId("feature-flag-planner")).toBeInTheDocument();
    expect(screen.getByTestId("rollout-percentage")).toHaveValue(25);
    expect(screen.getByTestId("rollout-value")).toHaveTextContent("25%");
    expect(screen.getByTestId("targeting-summary")).toHaveTextContent(
      "plan = pro",
    );
    expect(screen.getByTestId("prerequisite-value")).toHaveTextContent(
      "New Checkout",
    );
    expect(screen.getAllByTestId("stage-row")).toHaveLength(3);
    expect(screen.getByTestId("schedule-status")).toHaveTextContent(
      "Schedule is valid.",
    );
  });

  it("rejects out-of-range rollout percentages and keeps the last valid value", async () => {
    const user = userEvent.setup();
    render(<App />);

    const input = screen.getByTestId("rollout-percentage");

    await user.clear(input);
    await user.type(input, "65");
    expect(input).toHaveValue(65);

    fireEvent.change(input, { target: { value: "150" } });
    expect(input).toHaveValue(65);
  });

  it("supports zero percent rollout", async () => {
    const user = userEvent.setup();
    render(<App />);

    const input = screen.getByTestId("rollout-percentage");
    await user.clear(input);
    await user.type(input, "0");

    expect(input).toHaveValue(0);
    expect(screen.getByTestId("rollout-value")).toHaveTextContent("0%");
  });

  it("updates targeting attributes and values", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(
      screen.getByTestId("targeting-attribute"),
      "region",
    );
    await user.clear(screen.getByTestId("targeting-value"));
    await user.type(screen.getByTestId("targeting-value"), "eu-west");

    expect(screen.getByTestId("targeting-summary")).toHaveTextContent(
      "region = eu-west",
    );
  });

  it("disables targeting and removes the active targeting rule", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("targeting-enabled"));

    expect(screen.getByTestId("targeting-attribute")).toBeDisabled();
    expect(screen.getByTestId("targeting-value")).toBeDisabled();
    expect(screen.getByTestId("targeting-summary")).toHaveTextContent(
      "No active user targeting rule.",
    );
  });

  it("changes or clears the prerequisite flag", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(
      screen.getByTestId("prerequisite-select"),
      "account-v2",
    );
    expect(screen.getByTestId("prerequisite-value")).toHaveTextContent(
      "Account V2",
    );

    await user.selectOptions(screen.getByTestId("prerequisite-select"), "");
    expect(screen.getByTestId("prerequisite-value")).toHaveTextContent(
      "No prerequisite",
    );
  });

  it("adds and removes rollout stages", async () => {
    const user = userEvent.setup();
    render(<App />);

    const rows = screen.getAllByTestId("stage-row");
    const lastRow = rows[rows.length - 1];

    await user.clear(within(lastRow).getByRole("spinbutton"));
    await user.type(within(lastRow).getByRole("spinbutton"), "90");

    await user.click(screen.getByTestId("add-stage"));
    expect(screen.getAllByTestId("stage-row")).toHaveLength(4);

    await user.click(screen.getAllByTestId("remove-stage")[3]);
    expect(screen.getAllByTestId("stage-row")).toHaveLength(3);
  });

  it("reports a schedule with non-increasing percentages", async () => {
    const user = userEvent.setup();
    render(<App />);

    const rows = screen.getAllByTestId("stage-row");
    const secondPercentage = within(rows[1]).getByRole("spinbutton");

    await user.clear(secondPercentage);
    await user.type(secondPercentage, "5");

    expect(screen.getByTestId("schedule-error")).toHaveTextContent(
      "Stage percentages must strictly increase.",
    );
    expect(screen.queryByTestId("schedule-status")).not.toBeInTheDocument();
  });

  it("reports a stage date that precedes the previous stage", async () => {
    const user = userEvent.setup();
    render(<App />);

    const rows = screen.getAllByTestId("stage-row");
    const secondDate = within(rows[1]).getByLabelText("Stage date");

    await user.clear(secondDate);
    await user.type(secondDate, "2026-12-01");

    expect(screen.getByTestId("schedule-error")).toHaveTextContent(
      "Stage dates must not precede the previous stage.",
    );
  });

  it("reports an invalid stage percentage", async () => {
    const user = userEvent.setup();
    render(<App />);

    const firstPercentage = screen
      .getAllByTestId("stage-row")[0]
      .querySelector('input[aria-label="Stage percentage"]');

    await user.clear(firstPercentage);
    await user.type(firstPercentage, "0");

    expect(screen.getByTestId("schedule-error")).toHaveTextContent(
      "Stage 1: percentage must be an integer from 1 to 100.",
    );
  });

  it("reports an empty schedule", async () => {
    const user = userEvent.setup();
    render(<App />);

    while (screen.queryAllByTestId("remove-stage").length > 0) {
      await user.click(screen.getAllByTestId("remove-stage")[0]);
    }

    expect(screen.getByTestId("schedule-error")).toHaveTextContent(
      "Add at least one rollout stage.",
    );
  });
});
