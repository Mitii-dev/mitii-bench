import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  App,
  autoAssign,
  calculateCapacity,
  getEligibleEmployees,
} from "../src/App.jsx";

describe("workforce capacity calculations", () => {
  const employees = [
    {
      id: "A",
      name: "Alex",
      skills: ["Support"],
      weeklyCapacity: 40,
      existingWorkload: 16,
      leave: [],
    },
    {
      id: "B",
      name: "Blair",
      skills: ["Support"],
      weeklyCapacity: 32,
      existingWorkload: 20,
      leave: ["2026-12-07"],
    },
    {
      id: "C",
      name: "Casey",
      skills: ["Network"],
      weeklyCapacity: 40,
      existingWorkload: 10,
      leave: [],
    },
  ];

  const demand = {
    id: "D1",
    date: "2026-12-07",
    shift: "Morning",
    skill: "Support",
    required: 1,
    hours: 8,
    assigned: [],
  };

  it("calculates remaining capacity using existing and assigned workload", () => {
    const demands = [{ ...demand, assigned: ["A"] }];

    expect(calculateCapacity(employees[0], demands)).toEqual({
      assignedHours: 8,
      usedHours: 24,
      remaining: 16,
      utilization: 60,
    });
  });

  it("excludes employees who lack the required skill or are on leave", () => {
    const eligible = getEligibleEmployees(demand, employees, [demand]);

    expect(eligible.map((employee) => employee.id)).toEqual(["A"]);
  });

  it("excludes employees without enough remaining weekly capacity", () => {
    const limitedEmployee = {
      ...employees[0],
      existingWorkload: 36,
    };

    const eligible = getEligibleEmployees(demand, [limitedEmployee], [demand]);

    expect(eligible).toHaveLength(0);
  });

  it("prevents assignment to overlapping shifts", () => {
    const otherDemand = {
      ...demand,
      id: "D2",
      assigned: ["A"],
    };

    const eligible = getEligibleEmployees(demand, employees, [
      demand,
      otherDemand,
    ]);

    expect(eligible.some((employee) => employee.id === "A")).toBe(false);
  });

  it("auto-assigns eligible employees without exceeding demand or capacity", () => {
    const result = autoAssign([{ ...demand, required: 2 }], employees);

    expect(result[0].assigned).toEqual(["A"]);
    expect(result[0].assigned.length).toBeLessThanOrEqual(2);
    expect(
      calculateCapacity(employees[0], result).usedHours,
    ).toBeLessThanOrEqual(40);
  });

  it("does not assign the same employee to overlapping demand items", () => {
    const demands = [
      { ...demand, id: "D1", required: 1 },
      { ...demand, id: "D2", required: 1 },
    ];

    const result = autoAssign(demands, employees);
    const assignedIds = result.flatMap((item) => item.assigned);

    expect(new Set(assignedIds).size).toBe(assignedIds.length);
  });
});

describe("Workforce Capacity Planner interface", () => {
  it("renders the dashboard and seeded demand", () => {
    render(<App />);

    expect(
      screen.getByRole("heading", { name: "Workforce Capacity Planner" }),
    ).toBeTruthy();
    expect(screen.getByText("Staffing demand")).toBeTruthy();
    expect(screen.getByText("Employee capacity")).toBeTruthy();

    const skillFilter = screen.getByRole("combobox", {
      name: "Filter by skill",
    });

    expect(
      within(skillFilter).getByRole("option", {
        name: "Customer Support",
      }),
    ).toBeTruthy();

    expect(
      within(skillFilter).getByRole("option", {
        name: "Network Operations",
      }),
    ).toBeTruthy();
  });

  it("assigns an eligible employee and updates the assigned count", () => {
    render(<App />);

    const select = screen.getByRole("combobox", {
      name: "Employee for Customer Support Morning",
    });

    fireEvent.change(select, { target: { value: "E-101" } });

    const demandCard = select.closest("article");

    fireEvent.click(within(demandCard).getByRole("button", { name: "Assign" }));

    expect(within(demandCard).getByText("1 / 2")).toBeTruthy();
    expect(screen.getByRole("status").textContent).toContain(
      "assigned successfully",
    );
  });

  it("removes an assignment and restores employee capacity", () => {
    render(<App />);

    const select = screen.getByRole("combobox", {
      name: "Employee for Customer Support Morning",
    });

    fireEvent.change(select, { target: { value: "E-101" } });

    const demandCard = select.closest("article");

    fireEvent.click(within(demandCard).getByRole("button", { name: "Assign" }));

    fireEvent.click(
      within(demandCard).getByRole("button", {
        name: "Remove Amelia Carter from Customer Support",
      }),
    );

    expect(within(demandCard).getByText("0 / 2")).toBeTruthy();
    expect(screen.getByRole("status").textContent).toContain(
      "capacity restored",
    );
  });

  it("filters demand by skill", () => {
    render(<App />);

    fireEvent.change(
      screen.getByRole("combobox", { name: "Filter by skill" }),
      { target: { value: "Security" } },
    );

    const skillFilter = screen.getByRole("combobox", {
      name: "Filter by skill",
    });

    expect(
      within(skillFilter).getByRole("option", { name: "Security" }),
    ).toBeTruthy();

    expect(screen.getByText("Security", { selector: "strong" })).toBeTruthy();

    expect(
      screen.queryByText("Customer Support", { selector: "strong" }),
    ).toBeNull();
  });

  it("runs auto-assignment and displays feedback", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Auto Assign" }));

    expect(screen.getByRole("status")).toBeTruthy();
    expect(screen.getByText("Assigned positions")).toBeTruthy();
  });
});
