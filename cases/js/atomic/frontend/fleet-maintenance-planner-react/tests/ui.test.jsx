import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import {
  App,
  getMaintenanceDetails,
  getMaintenanceStatus,
} from "../src/App.jsx";

const vehicle = {
  id: "V-1",
  odometer: 12500,
};

const maintenanceItem = {
  id: "M-1",
  vehicleId: "V-1",
  task: "Engine oil",
  intervalKm: 5000,
  intervalDays: 180,
  lastServiceOdometer: 10000,
  lastServiceDate: "2026-06-01",
};

describe("maintenance calculations", () => {
  it("calculates the next mileage and date from the service intervals", () => {
    expect(getMaintenanceDetails(maintenanceItem)).toEqual({
      nextDueOdometer: 15000,
      nextDueDate: "2026-11-28",
    });
  });

  it("marks maintenance overdue when the mileage interval is reached", () => {
    expect(
      getMaintenanceStatus(
        maintenanceItem,
        { ...vehicle, odometer: 15000 },
        "2026-10-01",
      ),
    ).toBe("Overdue");
  });

  it("marks maintenance overdue when its due date has passed", () => {
    expect(
      getMaintenanceStatus(
        maintenanceItem,
        { ...vehicle, odometer: 11000 },
        "2026-12-01",
      ),
    ).toBe("Overdue");
  });

  it("marks maintenance due soon when it is within 500 km", () => {
    expect(
      getMaintenanceStatus(
        maintenanceItem,
        { ...vehicle, odometer: 14500 },
        "2026-10-01",
      ),
    ).toBe("Due Soon");
  });

  it("marks maintenance upcoming when it is outside both due thresholds", () => {
    expect(
      getMaintenanceStatus(
        maintenanceItem,
        { ...vehicle, odometer: 12000 },
        "2026-10-01",
      ),
    ).toBe("Upcoming");
  });
});

describe("Fleet Maintenance Scheduler interface", () => {
  it("renders the fleet, maintenance schedule, and service history", () => {
    render(<App />);

    expect(
      screen.getByRole("heading", { name: "Fleet Maintenance Scheduler" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "Fleet vehicles" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "Maintenance schedule" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "Service history" }),
    ).toBeTruthy();

    const fleet = screen
      .getByRole("heading", { name: "Fleet vehicles" })
      .closest("section");

    expect(within(fleet).getByText("KA 03 MN 4102")).toBeTruthy();
    expect(within(fleet).getByText("KA 05 AB 7821")).toBeTruthy();
  });

  it("updates a vehicle's odometer after a valid reading", () => {
    render(<App />);

    fireEvent.change(screen.getByLabelText("New odometer reading (km)"), {
      target: { value: "50000" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Update mileage" }));

    const fleet = screen
      .getByRole("heading", { name: "Fleet vehicles" })
      .closest("section");

    expect(within(fleet).getByText("50,000 km")).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("rejects an odometer reading that is not greater than the current reading", () => {
    render(<App />);

    fireEvent.change(screen.getByLabelText("New odometer reading (km)"), {
      target: { value: "48000" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Update mileage" }));

    expect(screen.getByRole("alert").textContent).toMatch(/greater than/i);
    expect(screen.queryByText("48,000 km")).toBeNull();
  });

  it("filters maintenance items by status", () => {
    render(<App />);

    fireEvent.change(screen.getByLabelText("Filter maintenance by status"), {
      target: { value: "Overdue" },
    });

    const schedule = screen
      .getByRole("heading", {
        name: "Maintenance schedule",
      })
      .closest("section");

    const maintenanceCards = within(schedule).getAllByRole("article");

    expect(maintenanceCards.length).toBeGreaterThan(0);

    for (const card of maintenanceCards) {
      expect(within(card).getByText("Overdue")).toBeTruthy();
      expect(within(card).queryByText("Upcoming")).toBeNull();
    }
  });

  it("logs a service and adds it to service history", () => {
    render(<App />);

    const serviceButtons = screen.getAllByRole("button", {
      name: /Log service — Engine oil and filter/i,
    });

    fireEvent.click(serviceButtons[0]);

    const history = screen.getByRole("heading", {
      name: "Service history",
    }).parentElement;

    expect(
      within(history).getAllByText("Engine oil and filter").length,
    ).toBeGreaterThan(5);
    expect(within(history).getAllByText("48,200 km").length).toBeGreaterThan(0);
  });

  it("restores the seeded data when reset is selected", () => {
    render(<App />);

    fireEvent.change(screen.getByLabelText("New odometer reading (km)"), {
      target: { value: "50000" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Update mileage" }));

    fireEvent.click(screen.getByRole("button", { name: "Reset demo data" }));

    const fleet = screen
      .getByRole("heading", { name: "Fleet vehicles" })
      .closest("section");

    expect(within(fleet).getByText("48,200 km")).toBeTruthy();
  });
});
