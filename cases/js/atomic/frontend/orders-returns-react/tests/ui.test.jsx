import React from "react";
import { afterEach, describe, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

afterEach(() => {
  cleanup();
});

describe("Orders and Returns", () => {
  it("renders the order list, selected order, and tracking timeline", () => {
    render(<App />);

    expect(screen.getByTestId("orders-dashboard")).toBeTruthy();
    expect(screen.getByTestId("order-list")).toBeTruthy();
    expect(screen.getByTestId("order-details").textContent).toContain(
      "ORD-2048",
    );
    expect(screen.getByTestId("order-timeline").textContent).toContain(
      "Processing",
    );
    expect(screen.getByTestId("cancel-order")).toBeTruthy();
  });

  it("saves a newly selected delivery slot only after confirmation", () => {
    render(<App />);

    const slot = screen.getByTestId("delivery-slot");
    fireEvent.change(slot, {
      target: { value: "Dec 3, 1:00 PM – 4:00 PM" },
    });

    expect(screen.getByTestId("order-details").textContent).toContain(
      "Dec 3, 9:00 AM – 12:00 PM",
    );

    fireEvent.click(screen.getByTestId("update-delivery-slot"));

    expect(screen.getByTestId("order-details").textContent).toContain(
      "Dec 3, 1:00 PM – 4:00 PM",
    );
    expect(screen.getByRole("status").textContent).toContain(
      "Delivery slot updated",
    );
  });

  it("requires confirmation before cancelling an eligible order", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("cancel-order"));
    expect(screen.getByTestId("cancellation-dialog")).toBeTruthy();

    fireEvent.click(screen.getByTestId("confirm-cancellation"));

    expect(screen.queryByTestId("cancellation-dialog")).toBeNull();
    expect(screen.getByTestId("order-details").textContent).toContain(
      "Cancelled",
    );
    expect(screen.queryByTestId("cancel-order")).toBeNull();
  });

  it("does not offer cancellation for an already delivered order", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: /ORD-2047/ }));

    expect(screen.queryByTestId("cancel-order")).toBeNull();
    expect(screen.getByTestId("return-section")).toBeTruthy();
  });

  it("calculates and submits a partial refund for a returned item", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: /ORD-2047/ }));

    fireEvent.change(screen.getByTestId("return-quantity"), {
      target: { value: "1" },
    });
    fireEvent.change(screen.getByTestId("return-reason"), {
      target: { value: "Damaged" },
    });

    expect(screen.getByTestId("return-refund-preview").textContent).toContain(
      "$15.00",
    );

    fireEvent.click(screen.getByTestId("submit-return"));

    expect(screen.getByRole("status").textContent).toContain(
      "Return requested for 1 Ceramic Mug",
    );
    expect(screen.getByRole("status").textContent).toContain("$15.00");
  });

  it("rejects a return quantity greater than the purchased quantity", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: /ORD-2047/ }));

    fireEvent.change(screen.getByTestId("return-quantity"), {
      target: { value: "3" },
    });
    fireEvent.change(screen.getByTestId("return-reason"), {
      target: { value: "Damaged" },
    });
    fireEvent.click(screen.getByTestId("submit-return"));

    expect(screen.getByRole("alert").textContent).toContain(
      "valid return quantity",
    );
    expect(screen.queryByText(/Return requested for/)).toBeNull();
  });

  it("updates the order when the customer accepts the available inventory quantity", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: /ORD-2049/ }));
    expect(screen.getByTestId("inventory-change").textContent).toContain(
      "Only 1 Desk Lamp",
    );

    fireEvent.click(screen.getByTestId("accept-available-quantity"));

    expect(screen.queryByTestId("inventory-change")).toBeNull();
    expect(screen.getByTestId("order-details").textContent).toContain(
      "Quantity: 1",
    );
    expect(screen.getByTestId("order-details").textContent).toContain("$60.00");
    expect(screen.getByRole("status").textContent).toContain(
      "Updated quantity accepted",
    );
  });

  it("removes the unavailable item when the customer chooses that option", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: /ORD-2049/ }));
    fireEvent.click(screen.getByTestId("remove-unavailable-item"));

    expect(screen.queryByTestId("inventory-change")).toBeNull();
    expect(screen.getByTestId("order-details").textContent).toContain(
      "Quantity: 0",
    );
    expect(screen.getByTestId("order-details").textContent).toContain("$0.00");
    expect(screen.getByRole("status").textContent).toContain(
      "unavailable item has been removed",
    );
  });
});
