import { afterEach, describe, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

afterEach(cleanup);

const selectBooking = (id) => {
  fireEvent.click(screen.getByRole("button", { name: new RegExp(id) }));
};

describe("Booking Management", () => {
  it("renders availability, reservations, and the selected booking timeline", () => {
    render(<App />);

    expect(screen.getByTestId("booking-dashboard")).toBeTruthy();
    expect(screen.getByTestId("availability-grid")).toBeTruthy();
    expect(screen.getByTestId("booking-list")).toBeTruthy();
    expect(screen.getByTestId("booking-details").textContent).toContain(
      "BK-1001",
    );
    expect(screen.getByTestId("booking-timeline").textContent).toContain(
      "Booking created",
    );
  });

  it("creates a confirmed booking when the selected slot has capacity", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("customer-name"), {
      target: { value: "Morgan Chen" },
    });
    fireEvent.click(screen.getByTestId("create-booking"));

    expect(screen.getByTestId("booking-list").textContent).toContain(
      "Morgan Chen",
    );
    expect(screen.getByTestId("booking-details").textContent).toContain(
      "Confirmed",
    );
    expect(screen.getByRole("status").textContent).toContain(
      "Booking BK-1004 confirmed",
    );
  });

  it("prevents a duplicate confirmed booking for the same customer and slot", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("customer-name"), {
      target: { value: "Alex Morgan" },
    });
    fireEvent.click(screen.getByTestId("create-booking"));

    expect(screen.getByRole("alert").textContent).toContain(
      "already has a confirmed booking",
    );
    expect(screen.getByTestId("booking-list").textContent).not.toContain(
      "BK-1004",
    );
  });

  it("offers the waitlist instead of confirming a booking for a full slot", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("booking-time"), {
      target: { value: "11:00" },
    });

    expect(screen.getByTestId("create-booking").disabled).toBe(true);
    expect(screen.getByTestId("join-waitlist")).toBeTruthy();

    fireEvent.change(screen.getByTestId("customer-name"), {
      target: { value: "Sam Rivera" },
    });
    fireEvent.click(screen.getByTestId("join-waitlist"));

    expect(screen.getByTestId("waitlist").textContent).toContain("Sam Rivera");
    expect(screen.getByTestId("booking-list").textContent).not.toContain(
      "Sam Rivera",
    );
  });

  it("reschedules a confirmed booking to an available slot and records the event", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("reschedule-date"), {
      target: { value: "2026-12-06" },
    });
    fireEvent.change(screen.getByTestId("reschedule-time"), {
      target: { value: "12:00" },
    });
    fireEvent.click(screen.getByTestId("reschedule-booking"));

    expect(screen.getByTestId("booking-details").textContent).toContain(
      "Dec 6, 2026",
    );
    expect(screen.getByTestId("booking-details").textContent).toContain(
      "12:00 PM",
    );
    expect(screen.getByTestId("booking-timeline").textContent).toContain(
      "Booking rescheduled",
    );
  });

  it("does not reschedule a booking into a full slot", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("reschedule-date"), {
      target: { value: "2026-12-05" },
    });
    fireEvent.change(screen.getByTestId("reschedule-time"), {
      target: { value: "11:00" },
    });
    fireEvent.click(screen.getByTestId("reschedule-booking"));

    expect(screen.getByRole("alert").textContent).toContain(
      "selected slot is full",
    );
    expect(screen.getByTestId("booking-details").textContent).toContain(
      "10:00 AM",
    );
  });

  it("requires confirmation and cancels a booking outside the 24-hour window", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("cancel-booking"));
    expect(screen.getByTestId("cancellation-dialog")).toBeTruthy();

    fireEvent.click(screen.getByTestId("confirm-cancellation"));

    expect(screen.queryByTestId("cancellation-dialog")).toBeNull();
    expect(screen.getByTestId("booking-details").textContent).toContain(
      "Cancelled",
    );
    expect(screen.getByTestId("booking-timeline").textContent).toContain(
      "Booking cancelled",
    );
  });

  it("disables cancellation within the 24-hour cancellation window", () => {
    render(<App />);

    selectBooking("BK-1003");

    expect(screen.getByTestId("cancel-booking").disabled).toBe(true);
    expect(screen.queryByTestId("cancellation-dialog")).toBeNull();
  });

  it("promotes the earliest waitlisted customer when a matching booking is cancelled", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("booking-time"), {
      target: { value: "11:00" },
    });
    fireEvent.change(screen.getByTestId("customer-name"), {
      target: { value: "Waitlist Customer" },
    });
    fireEvent.click(screen.getByTestId("join-waitlist"));

    selectBooking("BK-1002");
    fireEvent.click(screen.getByTestId("cancel-booking"));
    fireEvent.click(screen.getByTestId("confirm-cancellation"));

    expect(screen.getByTestId("booking-list").textContent).toContain(
      "Waitlist Customer",
    );
    expect(screen.getByTestId("waitlist").textContent).not.toContain(
      "Waitlist Customer",
    );
    expect(screen.getByRole("status").textContent).toContain(
      "promoted from the waitlist",
    );
  });

  it("applies an incoming capacity update and blocks a now-full slot", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("refresh-availability"));

    expect(screen.getByTestId("availability-grid").textContent).toContain(
      "0 of 1 seats available",
    );
    expect(screen.getByRole("status").textContent).toContain(
      "Live update received",
    );

    fireEvent.change(screen.getByTestId("customer-name"), {
      target: { value: "New Customer" },
    });

    expect(screen.getByTestId("create-booking").disabled).toBe(true);
    expect(screen.getByTestId("join-waitlist")).toBeTruthy();
  });
});
