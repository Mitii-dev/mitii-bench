import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  App,
  TECHNICIANS,
  JOBS,
  autoDispatch,
  distanceKm,
  getEligibleTechnicians,
  travelMinutes,
  validateAssignment,
} from "../src/App.jsx";

describe("Field Service Dispatch calculations", () => {
  it("calculates geographic distance and deterministic travel time", () => {
    const pointA = { lat: 12.9716, lng: 77.5946 };
    const pointB = { lat: 12.9352, lng: 77.6245 };

    expect(distanceKm(pointA, pointB)).toBeGreaterThan(0);
    expect(travelMinutes(pointA, pointB)).toBeGreaterThan(5);
    expect(travelMinutes(pointA, pointB)).toBe(travelMinutes(pointA, pointB));
  });

  it("rejects T-102 when assigned on their day off", () => {
    const job = {
      ...JOBS.find((item) => item.id === "J-203"),
      date: "2026-12-08",
    };
    const technician = TECHNICIANS.find((item) => item.id === "T-102");

    const result = validateAssignment(job, technician, JOBS, []);

    expect(result.eligible).toBe(false);
    expect(result.reason).toMatch(/unavailable/i);
  });

  it("rejects T-105 when assigned on their day off", () => {
    const job = {
      ...JOBS.find((item) => item.id === "J-204"),
      date: "2026-12-09",
    };
    const technician = TECHNICIANS.find((item) => item.id === "T-105");

    const result = validateAssignment(job, technician, JOBS, []);

    expect(result.eligible).toBe(false);
    expect(result.reason).toMatch(/unavailable/i);
  });

  it("does not offer technicians who cannot meet the service constraints", () => {
    const job = JOBS.find((item) => item.id === "J-207");
    const eligible = getEligibleTechnicians(job, TECHNICIANS, JOBS, []);

    expect(
      eligible.every((person) =>
        job.skills.every((skill) => person.skills.includes(skill)),
      ),
    ).toBe(true);
    expect(eligible.some((person) => person.id === "T-103")).toBe(false);
  });

  it("prevents assigning the same job twice", () => {
    const job = JOBS.find((item) => item.id === "J-201");
    const technician = TECHNICIANS.find((item) => item.id === "T-104");
    const assignments = [{ jobId: job.id, technicianId: technician.id }];

    const result = validateAssignment(job, technician, JOBS, assignments);

    expect(result.eligible).toBe(false);
    expect(result.reason).toMatch(/already assigned/i);
  });

  it("auto-dispatches without duplicate job assignments", () => {
    const result = autoDispatch(JOBS, TECHNICIANS);

    expect(new Set(result.map((item) => item.jobId)).size).toBe(result.length);
    expect(result.length).toBeGreaterThan(0);

    for (const assignment of result) {
      const job = JOBS.find((item) => item.id === assignment.jobId);
      const technician = TECHNICIANS.find(
        (item) => item.id === assignment.technicianId,
      );

      expect(
        validateAssignment(
          job,
          technician,
          JOBS,
          result.filter((item) => item.jobId !== assignment.jobId),
        ).eligible,
      ).toBe(true);
    }
  });
});

describe("Field Service Dispatch interface", () => {
  it("renders the dispatch dashboard and job queue", () => {
    render(<App />);

    expect(
      screen.getByRole("heading", { name: "Field Service Dispatch" }),
    ).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Job queue" })).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "Technician capacity" }),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Auto Dispatch" })).toBeTruthy();
  });

  it("assigns a job to an eligible technician", async () => {
    const user = userEvent.setup();
    render(<App />);

    const jobSelect = screen.getByRole("combobox", {
      name: "Technician for Cooling system failure",
    });

    const jobCard = jobSelect.closest("article");
    const options = within(jobSelect).getAllByRole("option");

    expect(options.length).toBeGreaterThan(1);

    await user.selectOptions(jobSelect, options[1].value);

    await user.click(
      within(jobCard).getByRole("button", { name: "Assign job" }),
    );

    expect(screen.getByRole("status").textContent).toMatch(/assigned to/i);
  });
  it("removes an existing assignment", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(
      screen.getAllByRole("button", { name: "Remove assignment" })[0],
    );

    expect(screen.getByRole("status").textContent).toMatch(
      /capacity restored/i,
    );
  });

  it("filters jobs by priority", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Filter jobs by priority" }),
      "Critical",
    );

    expect(screen.getByText("Cooling system failure")).toBeTruthy();
    expect(screen.queryByText("Water line repair")).toBeNull();
  });

  it("runs auto dispatch and displays feedback", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Auto Dispatch" }));

    expect(screen.getByRole("status")).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "Technician capacity" }),
    ).toBeTruthy();
  });

  it("shows an empty state when filters match no jobs", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Filter jobs by date" }),
      "2026-12-10",
    );
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Filter jobs by priority" }),
      "Critical",
    );

    expect(
      screen.getByText("No jobs match the selected filters."),
    ).toBeTruthy();
  });
});
