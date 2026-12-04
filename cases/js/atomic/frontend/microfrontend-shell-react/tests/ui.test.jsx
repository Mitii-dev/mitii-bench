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

describe("Microfrontend Shell", () => {
  it("renders the host shell, registry, navigation, and event tools", () => {
    render(<App />);

    expect(screen.getByTestId("microfrontend-shell")).toBeTruthy();
    expect(screen.getByTestId("module-registry")).toBeTruthy();
    expect(screen.getByTestId("shared-navigation")).toBeTruthy();
    expect(screen.getByTestId("module-slot")).toBeTruthy();
    expect(screen.getByTestId("event-console")).toBeTruthy();
    expect(screen.getByTestId("lifecycle-log")).toBeTruthy();
  });

  it("mounts multiple independent modules", async () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Mount Overview" }));
    fireEvent.click(screen.getByRole("button", { name: "Mount Orders" }));

    const overview = await screen.findByTestId("module-overview");
    const orders = await screen.findByTestId("module-orders");

    expect(
      within(overview).getByText("Welcome to the Overview module."),
    ).toBeTruthy();
    expect(
      within(orders).getByText(
        "Manage orders and add items to the shared cart.",
      ),
    ).toBeTruthy();
  });

  it("broadcasts shared navigation changes to mounted modules", async () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Mount Overview" }));
    fireEvent.click(screen.getByRole("button", { name: "Mount Inventory" }));

    const overview = await screen.findByTestId("module-overview");
    const inventory = await screen.findByTestId("module-inventory");

    fireEvent.click(
      screen.getByRole("button", { name: "Inventory", exact: true }),
    );

    expect(within(overview).getByText("Active route: /inventory")).toBeTruthy();
    expect(
      within(inventory).getByText("Active route: /inventory"),
    ).toBeTruthy();
    const navigation = screen.getByTestId("shared-navigation");

    expect(navigation.textContent).toContain("Current host route: /inventory");
  });

  it("delivers validated events from modules to the host console", async () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Mount Orders" }));

    const orders = await screen.findByTestId("module-orders");

    fireEvent.click(
      within(orders).getByRole("button", { name: "Add sample item" }),
    );

    const eventConsole = screen.getByTestId("event-console");

    expect(within(eventConsole).getByText("cart:item-added")).toBeTruthy();
    expect(eventConsole.textContent).toContain("Sample order item");
  });

  it("rejects invalid event payloads", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Test invalid event" }));

    expect(screen.getByRole("alert").textContent).toContain(
      "Rejected invalid event",
    );
    expect(screen.getByText("No events received yet.")).toBeTruthy();
  });

  it("shows a module loading failure and allows retry", async () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Mount Reports" }));

    const error = await screen.findByTestId("module-error");

    expect(error.textContent).toContain("Reports module could not be loaded");

    fireEvent.click(screen.getByRole("button", { name: "Retry Reports" }));

    expect(await screen.findByTestId("module-reports")).toBeTruthy();
  });

  it("cleans up event subscriptions when a module is unmounted", async () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Mount Overview" }));

    const overview = await screen.findByTestId("module-overview");

    expect(screen.getByText("1", { selector: "strong" }).textContent).toBe("1");

    fireEvent.click(
      within(overview).getByRole("button", {
        name: "Unmount Overview",
      }),
    );

    expect(await screen.findByText("overview: unmounted")).toBeTruthy();

    expect(screen.getByText("0", { selector: "strong" }).textContent).toBe("0");

    expect(screen.queryByTestId("module-overview")).toBeNull();
  });

  it("records module lifecycle events", async () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Mount Overview" }));

    await screen.findByTestId("module-overview");

    const lifecycle = screen.getByTestId("lifecycle-log");

    expect(lifecycle.textContent).toContain("overview: loaded");
    expect(lifecycle.textContent).toContain("overview: mounted");
  });
});
