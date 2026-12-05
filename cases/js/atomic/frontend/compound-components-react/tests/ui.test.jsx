import "@testing-library/jest-dom/vitest";
import React from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App, Tabs } from "../src/App.jsx";

function TestTabs({
  defaultValue,
  value,
  onValueChange,
  orientation = "horizontal",
}) {
  return (
    <Tabs.Root
      defaultValue={defaultValue}
      value={value}
      onValueChange={onValueChange}
      orientation={orientation}
    >
      <Tabs.List aria-label="Test tabs">
        <Tabs.Trigger value="first">First</Tabs.Trigger>
        <Tabs.Trigger value="second">Second</Tabs.Trigger>
        <Tabs.Trigger value="disabled" disabled>
          Disabled
        </Tabs.Trigger>
        <Tabs.Trigger value="third">Third</Tabs.Trigger>
      </Tabs.List>

      <Tabs.Content value="first">First panel</Tabs.Content>
      <Tabs.Content value="second">Second panel</Tabs.Content>
      <Tabs.Content value="disabled">Disabled panel</Tabs.Content>
      <Tabs.Content value="third">Third panel</Tabs.Content>
    </Tabs.Root>
  );
}

describe("Compound Tabs", () => {
  it("renders the demonstration application", () => {
    render(<App />);

    expect(
      screen.getByRole("heading", { name: "Compound Tabs" }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("tabs-root")).toBeInTheDocument();
  });

  it("selects the first enabled tab when no initial value is provided", () => {
    render(<TestTabs />);

    expect(screen.getByRole("tab", { name: "First" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByText("First panel")).toBeVisible();
  });

  it("supports uncontrolled selection through clicks", async () => {
    const user = userEvent.setup();
    render(<TestTabs defaultValue="first" />);

    await user.click(screen.getByRole("tab", { name: "Second" }));

    expect(screen.getByRole("tab", { name: "Second" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByText("Second panel")).toBeVisible();
    expect(screen.getByText("First panel")).not.toBeVisible();
  });

  it("supports controlled selection and reports changes", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    render(<TestTabs value="first" onValueChange={onValueChange} />);

    await user.click(screen.getByRole("tab", { name: "Second" }));

    expect(onValueChange).toHaveBeenCalledWith("second");
    expect(screen.getByRole("tab", { name: "First" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("moves focus and selection with horizontal arrow keys", async () => {
    const user = userEvent.setup();
    render(<TestTabs defaultValue="first" />);

    screen.getByRole("tab", { name: "First" }).focus();
    await user.keyboard("{ArrowRight}");

    expect(screen.getByRole("tab", { name: "Second" })).toHaveFocus();
    expect(screen.getByRole("tab", { name: "Second" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("skips disabled tabs and wraps around", async () => {
    const user = userEvent.setup();
    render(<TestTabs defaultValue="second" />);

    screen.getByRole("tab", { name: "Second" }).focus();
    await user.keyboard("{ArrowRight}");

    expect(screen.getByRole("tab", { name: "Third" })).toHaveFocus();

    await user.keyboard("{ArrowRight}");

    expect(screen.getByRole("tab", { name: "First" })).toHaveFocus();
  });

  it("supports Home and End navigation", async () => {
    const user = userEvent.setup();
    render(<TestTabs defaultValue="first" />);

    screen.getByRole("tab", { name: "First" }).focus();
    await user.keyboard("{End}");

    expect(screen.getByRole("tab", { name: "Third" })).toHaveFocus();

    await user.keyboard("{Home}");

    expect(screen.getByRole("tab", { name: "First" })).toHaveFocus();
  });

  it("uses vertical arrow keys when orientation is vertical", async () => {
    const user = userEvent.setup();
    render(<TestTabs defaultValue="first" orientation="vertical" />);

    const tabList = screen.getByRole("tablist");
    expect(tabList).toHaveAttribute("aria-orientation", "vertical");

    screen.getByRole("tab", { name: "First" }).focus();
    await user.keyboard("{ArrowDown}");

    expect(screen.getByRole("tab", { name: "Second" })).toHaveFocus();
  });

  it("associates each tab with its corresponding panel", () => {
    render(<TestTabs defaultValue="first" />);

    const tab = screen.getByRole("tab", { name: "First" });
    const panel = screen.getByRole("tabpanel", { name: "First" });

    expect(tab).toHaveAttribute("aria-controls", panel.id);
    expect(panel).toHaveAttribute("aria-labelledby", tab.id);
  });

  it("does not allow a disabled tab to be selected by clicking", async () => {
    const user = userEvent.setup();
    render(<TestTabs defaultValue="first" />);

    const disabledTab = screen.getByRole("tab", { name: "Disabled" });

    expect(disabledTab).toBeDisabled();

    await user.click(disabledTab);

    expect(screen.getByRole("tab", { name: "First" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("throws when a trigger is rendered outside Tabs.List", () => {
    expect(() =>
      render(
        <Tabs.Root defaultValue="first">
          <Tabs.Trigger value="first">First</Tabs.Trigger>
        </Tabs.Root>,
      ),
    ).toThrow("Tabs.Trigger must be rendered inside Tabs.List.");
  });

  it("throws when a compound component is rendered outside Tabs.Root", () => {
    expect(() =>
      render(<Tabs.Content value="first">First panel</Tabs.Content>),
    ).toThrow("Tabs.Content must be used inside Tabs.Root.");
  });
});
