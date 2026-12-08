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

describe("Indoor Wayfinding Map Editor", () => {
  it("renders both floor choices and the initial points of interest", () => {
    render(<App />);

    expect(screen.getByTestId("indoor-wayfinding-editor")).toBeTruthy();
    expect(screen.getByTestId("floor-map")).toBeTruthy();

    const floorSelector = screen.getByTestId("floor-selector");
    expect(within(floorSelector).getByText("Floor 1")).toBeTruthy();
    expect(within(floorSelector).getByText("Floor 2")).toBeTruthy();

    expect(screen.getAllByTestId("poi-item")).toHaveLength(6);
  });

  it("switches the active floor plan", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("floor-selector"), {
      target: { value: "F2" },
    });

    expect(screen.getByRole("button", { name: /Meeting Room/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Office/ })).toBeTruthy();
  });

  it("adds a point of interest to an available map node", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("poi-name"), {
      target: { value: "Reception Desk" },
    });
    fireEvent.change(screen.getByTestId("poi-category"), {
      target: { value: "Other" },
    });
    fireEvent.change(screen.getByTestId("poi-node"), {
      target: { value: "F1-A" },
    });
    fireEvent.click(screen.getByTestId("add-poi"));

    expect(screen.getAllByTestId("poi-item")).toHaveLength(7);

    const poiList = screen.getByTestId("poi-list");
    expect(within(poiList).getByText("Reception Desk")).toBeTruthy();
  });

  it("rejects a duplicate point of interest name", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("poi-name"), {
      target: { value: "Cafe" },
    });
    fireEvent.change(screen.getByTestId("poi-node"), {
      target: { value: "F1-A" },
    });
    fireEvent.click(screen.getByTestId("add-poi"));

    expect(screen.getAllByTestId("poi-item")).toHaveLength(6);
    expect(screen.getByRole("alert").textContent).toMatch(/already exists/i);
  });

  it("rejects an empty point of interest name", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("add-poi"));

    expect(screen.getAllByTestId("poi-item")).toHaveLength(6);
    expect(screen.getByRole("alert").textContent).toMatch(/enter a name/i);
  });

  it("finds an accessible route between floors using the elevator", () => {
    render(<App />);

    // Meeting Room makes the elevator route valid and deterministic.
    fireEvent.change(screen.getByTestId("route-destination"), {
      target: { value: "poi-4" },
    });
    fireEvent.click(screen.getByTestId("find-route"));

    const result = screen.getByTestId("route-result");

    expect(result).toBeTruthy();
    expect(within(result).getByText(/accessible route/i)).toBeTruthy();
    expect(within(result).getByText(/via Elevator/)).toBeTruthy();
    expect(within(result).getByText("Meeting Room")).toBeTruthy();
  });

  it("uses stairs when accessibility is disabled and stairs provide the shorter route", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("route-destination"), {
      target: { value: "poi-4" },
    });
    fireEvent.click(screen.getByTestId("accessible-route"));
    fireEvent.click(screen.getByTestId("find-route"));

    const result = screen.getByTestId("route-result");

    expect(result).toBeTruthy();
    expect(within(result).getByText(/standard route/i)).toBeTruthy();
    expect(within(result).getByText(/via Stairs/)).toBeTruthy();
  });

  it("does not display a route when the same POI is selected twice", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("route-destination"), {
      target: { value: "poi-1" },
    });
    fireEvent.click(screen.getByTestId("find-route"));

    expect(screen.queryByTestId("route-result")).toBeNull();
    expect(screen.getByTestId("route-error").textContent).toMatch(/different/i);
  });

  it("clears the previous route when the accessible option changes", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("find-route"));
    expect(screen.getByTestId("route-result")).toBeTruthy();

    fireEvent.click(screen.getByTestId("accessible-route"));

    expect(screen.queryByTestId("route-result")).toBeNull();
  });
});
