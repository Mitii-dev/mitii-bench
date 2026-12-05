import { describe, it, expect, beforeEach } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { App } from "../src/App.jsx";

describe("Email Campaign Manager", () => {
  beforeEach(() => {
    render(<App />);
  });

  it("renders the campaign manager and its main sections", () => {
    expect(screen.getByTestId("email-campaign-manager")).toBeTruthy();
    expect(screen.getByTestId("audience-builder")).toBeTruthy();
    expect(screen.getByTestId("inclusion-rules")).toBeTruthy();
    expect(screen.getByTestId("exclusion-rules")).toBeTruthy();
    expect(screen.getByTestId("recipient-estimate")).toBeTruthy();
    expect(screen.getByTestId("template-editor")).toBeTruthy();
    expect(screen.getAllByTestId("email-preview").length).toBeGreaterThan(0);
    expect(screen.getByTestId("campaign-schedule")).toBeTruthy();
    expect(screen.getByTestId("campaign-status").textContent).toBe("Draft");
    expect(screen.getByTestId("campaign-report")).toBeTruthy();
  });

  it("updates the estimated audience when the starting segment changes", () => {
    const estimate = screen.getByTestId("recipient-estimate");

    expect(estimate.textContent).toContain("12,000");

    fireEvent.change(screen.getByLabelText("Starting audience"), {
      target: { value: "active" },
    });

    expect(estimate.textContent).toContain("6,800");
  });

  it("adds inclusion groups and conditions and recalculates the estimate", () => {
    const inclusion = screen.getByTestId("inclusion-rules");
    const estimate = screen.getByTestId("recipient-estimate");
    const initialEstimate = estimate.textContent;

    const addGroupButton = within(inclusion).getByRole("button", {
      name: "+ Add rule group",
    });

    fireEvent.click(addGroupButton);

    expect(within(inclusion).getByText(/^Group\s*1/)).toBeTruthy();

    fireEvent.click(addGroupButton);

    expect(within(inclusion).getByText(/^Group\s*2/)).toBeTruthy();
    expect(estimate.textContent).not.toBe(initialEstimate);

    const addConditionButtons = within(inclusion).getAllByRole("button", {
      name: "+ Add condition",
    });

    fireEvent.click(addConditionButtons[1]);

    expect(
      within(inclusion).getByLabelText(
        "Include recipients group 2 condition 2 field",
      ),
    ).toBeTruthy();
  });

  it("removes an inclusion rule group", () => {
    const inclusion = screen.getByTestId("inclusion-rules");

    fireEvent.click(
      within(inclusion).getByRole("button", { name: "+ Add rule group" }),
    );

    expect(within(inclusion).getByText(/^Group 1/)).toBeTruthy();

    fireEvent.click(
      within(inclusion).getByRole("button", {
        name: "Remove include recipients group 1",
      }),
    );

    expect(within(inclusion).queryByText(/^Group 1/)).toBeNull();
  });

  it("supports exclusion rules and updates the estimate", () => {
    const exclusion = screen.getByTestId("exclusion-rules");
    const estimate = screen.getByTestId("recipient-estimate");
    const initialEstimate = estimate.textContent;

    fireEvent.click(
      within(exclusion).getByRole("button", { name: "+ Add rule group" }),
    );

    expect(estimate.textContent).not.toBe(initialEstimate);
    expect(within(exclusion).getByText("Group 1")).toBeTruthy();
  });

  it("updates the email preview when template fields change", () => {
    fireEvent.change(screen.getByLabelText("Email subject"), {
      target: { value: "Your account update" },
    });

    fireEvent.change(screen.getByLabelText("Email body"), {
      target: { value: "Hello there, this is the updated campaign." },
    });

    const previews = screen.getAllByTestId("email-preview");

    expect(
      previews.some((preview) =>
        preview.textContent.includes("Your account update"),
      ),
    ).toBe(true);

    expect(
      previews.some((preview) =>
        preview.textContent.includes("updated campaign"),
      ),
    ).toBe(true);
  });

  it("switches to preview mode", () => {
    fireEvent.click(screen.getByRole("button", { name: "Preview" }));

    const preview = screen.getByTestId("email-preview");
    expect(preview.textContent).toContain("What's new this season");
    expect(preview.textContent).toContain("Hello {{firstName}}");
  });

  it("resets edited template fields", () => {
    fireEvent.change(screen.getByLabelText("Email subject"), {
      target: { value: "Temporary subject" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Reset template" }));

    expect(screen.getByLabelText("Email subject").value).toBe(
      "What's new this season",
    );
  });

  it("validates required fields before sending", () => {
    fireEvent.change(screen.getByLabelText("Email subject"), {
      target: { value: "" },
    });

    fireEvent.click(screen.getByTestId("send-campaign"));

    expect(screen.getByRole("alert").textContent).toBe(
      "Enter an email subject.",
    );
    expect(screen.getByTestId("campaign-status").textContent).toBe("Draft");
  });

  it("requires a future date and time before scheduling", () => {
    fireEvent.click(screen.getByTestId("schedule-campaign"));

    expect(screen.getByRole("alert").textContent).toBe(
      "Choose a date and time for this campaign.",
    );

    fireEvent.change(screen.getByTestId("schedule-at"), {
      target: { value: "2000-01-01T10:00" },
    });

    fireEvent.click(screen.getByTestId("schedule-campaign"));

    expect(screen.getByRole("alert").textContent).toBe(
      "The scheduled date and time must be in the future.",
    );

    expect(screen.getByTestId("campaign-status").textContent).toBe("Draft");
  });

  it("schedules a campaign for a future date", () => {
    const future = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const localValue = new Date(
      future.getTime() - future.getTimezoneOffset() * 60000,
    )
      .toISOString()
      .slice(0, 16);

    fireEvent.change(screen.getByTestId("schedule-at"), {
      target: { value: localValue },
    });

    fireEvent.click(screen.getByTestId("schedule-campaign"));

    expect(screen.getByTestId("campaign-status").textContent).toBe("Scheduled");
    expect(screen.getByRole("status").textContent).toContain("Scheduled for");
  });

  it("can cancel a scheduled campaign", () => {
    const future = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const localValue = new Date(
      future.getTime() - future.getTimezoneOffset() * 60000,
    )
      .toISOString()
      .slice(0, 16);

    fireEvent.change(screen.getByTestId("schedule-at"), {
      target: { value: localValue },
    });
    fireEvent.click(screen.getByTestId("schedule-campaign"));
    fireEvent.click(screen.getByRole("button", { name: "Cancel schedule" }));

    expect(screen.getByTestId("campaign-status").textContent).toBe("Draft");
  });

  it("moves through sending and sent states and reports delivery metrics", () => {
    fireEvent.click(screen.getByTestId("send-campaign"));

    expect(screen.getByTestId("campaign-status").textContent).toBe("Sending");

    fireEvent.click(screen.getByRole("button", { name: "Complete delivery" }));

    expect(screen.getByTestId("campaign-status").textContent).toBe("Sent");

    const report = screen.getByTestId("campaign-report");
    expect(report.textContent).toContain("Delivered");
    expect(report.textContent).toContain("Opens");
    expect(report.textContent).toContain("Clicks");
    expect(report.textContent).toContain("100.0%");
  });

  it("prevents a second send after delivery has completed", () => {
    fireEvent.click(screen.getByTestId("send-campaign"));
    fireEvent.click(screen.getByRole("button", { name: "Complete delivery" }));

    expect(screen.getByTestId("send-campaign").hasAttribute("disabled")).toBe(
      true,
    );
    expect(screen.getByTestId("campaign-status").textContent).toBe("Sent");
  });
});
