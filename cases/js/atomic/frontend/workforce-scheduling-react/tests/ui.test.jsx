import { afterEach, describe, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

afterEach(cleanup);

describe("Workforce Scheduling", () => {
  it("renders the schedule, approval queues, and calculated timesheets", () => {
    render(<App />);

    expect(screen.getByTestId("workforce-dashboard")).toBeTruthy();
    expect(screen.getByTestId("shift-list").textContent).toContain("SH-1001");
    expect(screen.getByTestId("approval-queue").textContent).toContain(
      "SH-1003",
    );
    expect(screen.getByTestId("timesheet-summary").textContent).toContain(
      "18.50 hrs",
    );
  });

  it("creates a pending shift for an available employee", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("shift-employee"), {
      target: { value: "Ava Brooks" },
    });
    fireEvent.change(screen.getByTestId("shift-date"), {
      target: { value: "2026-12-05" },
    });
    fireEvent.change(screen.getByTestId("shift-start"), {
      target: { value: "09:00" },
    });
    fireEvent.change(screen.getByTestId("shift-end"), {
      target: { value: "17:00" },
    });
    fireEvent.change(screen.getByTestId("shift-break"), {
      target: { value: "60" },
    });
    fireEvent.click(screen.getByTestId("create-shift"));

    expect(screen.getByTestId("shift-list").textContent).toContain("SH-1005");
    expect(screen.getByTestId("shift-list").textContent).toContain("Pending");
    expect(screen.getByRole("status").textContent).toContain(
      "created and sent for approval",
    );
  });

  it("rejects a shift whose end time is not later than its start time", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("shift-start"), {
      target: { value: "17:00" },
    });
    fireEvent.change(screen.getByTestId("shift-end"), {
      target: { value: "09:00" },
    });
    fireEvent.click(screen.getByTestId("create-shift"));

    expect(screen.getByRole("alert").textContent).toContain(
      "end time must be later",
    );
    expect(screen.getByTestId("shift-list").textContent).not.toContain(
      "SH-1005",
    );
  });

  it("prevents overlapping shifts for the same employee", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("shift-date"), {
      target: { value: "2026-12-02" },
    });
    fireEvent.change(screen.getByTestId("shift-start"), {
      target: { value: "10:00" },
    });
    fireEvent.change(screen.getByTestId("shift-end"), {
      target: { value: "12:00" },
    });
    fireEvent.click(screen.getByTestId("create-shift"));

    expect(screen.getByRole("alert").textContent).toContain(
      "overlapping shift",
    );
    expect(screen.getByTestId("shift-list").textContent).not.toContain(
      "SH-1005",
    );
  });

  it("allows adjacent shifts and rejects an unavailable employee date", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("shift-date"), {
      target: { value: "2026-12-02" },
    });
    fireEvent.change(screen.getByTestId("shift-start"), {
      target: { value: "17:00" },
    });
    fireEvent.change(screen.getByTestId("shift-end"), {
      target: { value: "20:00" },
    });
    fireEvent.click(screen.getByTestId("create-shift"));

    expect(screen.getByTestId("shift-list").textContent).toContain("SH-1005");

    fireEvent.change(screen.getByTestId("shift-employee"), {
      target: { value: "Maya Chen" },
    });
    fireEvent.change(screen.getByTestId("shift-date"), {
      target: { value: "2026-12-03" },
    });
    fireEvent.click(screen.getByTestId("create-shift"));

    expect(screen.getByRole("alert").textContent).toContain(
      "Maya Chen is unavailable",
    );
  });

  it("updates timesheet totals when a pending shift is approved", () => {
    render(<App />);

    const queue = within(screen.getByTestId("approval-queue"));
    fireEvent.click(queue.getByTestId("approve-shift"));

    expect(screen.getByTestId("approval-queue").textContent).not.toContain(
      "SH-1003",
    );
    expect(screen.getByTestId("shift-list").textContent).toContain("Approved");
    expect(screen.getByTestId("timesheet-summary").textContent).toContain(
      "25.50 hrs",
    );
  });

  it("does not include rejected shifts in the timesheet totals", () => {
    render(<App />);

    const queue = within(screen.getByTestId("approval-queue"));
    fireEvent.click(queue.getByTestId("reject-shift"));

    expect(screen.getByTestId("timesheet-summary").textContent).toContain(
      "18.50 hrs",
    );
    expect(screen.getByTestId("approval-queue").textContent).not.toContain(
      "SH-1003",
    );
  });

  it("creates and approves a valid shift swap", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("swap-employee"), {
      target: { value: "Ava Brooks" },
    });
    fireEvent.click(screen.getByTestId("request-swap"));

    expect(screen.getByTestId("swap-queue").textContent).toContain("SW-1001");

    const queue = within(screen.getByTestId("swap-queue"));
    fireEvent.click(queue.getByTestId("approve-swap"));

    expect(screen.getByTestId("shift-list").textContent).toContain(
      "Ava Brooks",
    );
    expect(screen.getByTestId("timesheet-summary").textContent).toContain(
      "7.00 hrs",
    );
    expect(screen.getByTestId("swap-queue").textContent).not.toContain(
      "SW-1001",
    );
  });

  it("rejects a swap that would create an overlapping assignment", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("swap-employee"), {
      target: { value: "Liam Patel" },
    });
    fireEvent.click(screen.getByTestId("request-swap"));

    const queue = within(screen.getByTestId("swap-queue"));
    fireEvent.click(queue.getByTestId("approve-swap"));

    expect(screen.getByRole("alert").textContent).toContain(
      "overlapping shift",
    );
    expect(screen.getByTestId("shift-list").textContent).toContain("Maya Chen");
    expect(screen.getByTestId("swap-queue").textContent).toContain("SW-1001");
  });

  it("rejecting a swap leaves the original shift assignment unchanged", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("swap-employee"), {
      target: { value: "Ava Brooks" },
    });
    fireEvent.click(screen.getByTestId("request-swap"));

    const queue = within(screen.getByTestId("swap-queue"));
    fireEvent.click(queue.getByTestId("reject-swap"));

    expect(screen.getByTestId("shift-list").textContent).toContain("Maya Chen");
    expect(screen.getByTestId("shift-list").textContent).toContain(
      "SH-1001ApprovedMaya Chen",
    );
  });
});
