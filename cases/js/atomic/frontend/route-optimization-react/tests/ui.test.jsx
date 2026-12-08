import { afterEach, describe, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

describe("Multi-Stop Route Optimization", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders the fixed starting location and all delivery stops", () => {
    render(<App />);

    expect(screen.getByTestId("route-optimizer")).toBeInTheDocument();
    expect(screen.getByTestId("fixed-start")).toHaveTextContent("Depot");
    expect(screen.getAllByTestId("stop-item")).toHaveLength(5);
  });

  it("finds the minimum-distance feasible route", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("optimize-route"));

    expect(screen.getByTestId("route-result")).toBeInTheDocument();
    expect(screen.getByTestId("route-distance")).toHaveTextContent("20 units");

    const route = screen.getByTestId("route-stops");
    const routeText = route.textContent;

    expect(routeText.indexOf("Start: Depot")).toBeLessThan(
      routeText.indexOf("Stop A"),
    );
    expect(routeText.indexOf("Stop A")).toBeLessThan(
      routeText.indexOf("Stop B"),
    );
    expect(routeText.indexOf("Stop B")).toBeLessThan(
      routeText.indexOf("Stop E"),
    );
    expect(routeText.indexOf("Stop E")).toBeLessThan(
      routeText.indexOf("Stop D"),
    );
    expect(routeText.indexOf("Stop D")).toBeLessThan(
      routeText.indexOf("Stop C"),
    );

    expect(screen.getAllByTestId("route-stop")).toHaveLength(5);
  });

  it("reports the total delivery demand and capacity usage", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("optimize-route"));

    expect(screen.getByTestId("capacity-used")).toHaveTextContent(
      "17 / 18 units",
    );
  });

  it("rejects a route when vehicle capacity is insufficient", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("capacity-limit"), {
      target: { value: "16" },
    });

    fireEvent.click(screen.getByTestId("optimize-route"));

    expect(screen.getByTestId("route-error")).toHaveTextContent(
      "Insufficient capacity",
    );
    expect(screen.queryByTestId("route-result")).not.toBeInTheDocument();
  });

  it("rejects a departure time that makes the time windows infeasible", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("departure-time"), {
      target: { value: "09:00" },
    });

    fireEvent.click(screen.getByTestId("optimize-route"));

    expect(screen.getByTestId("route-error")).toHaveTextContent(
      "No feasible route satisfies all stop time windows.",
    );
    expect(screen.queryByTestId("route-result")).not.toBeInTheDocument();
  });

  it("calculates waiting time when arriving before a time window opens", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("optimize-route"));

    const routeStops = screen.getByTestId("route-stops");
    const firstStop = within(routeStops).getAllByTestId("route-stop")[0];

    expect(firstStop).toHaveTextContent("Arrival: 08:06");
    expect(firstStop).toHaveTextContent("Service starts: 08:10");
    expect(firstStop).toHaveTextContent("Waiting: 4 minutes");
  });

  it("invalidates the previous route when a constraint changes", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("optimize-route"));

    expect(screen.getByTestId("route-result")).toBeInTheDocument();

    fireEvent.change(screen.getByTestId("capacity-limit"), {
      target: { value: "16" },
    });

    expect(screen.queryByTestId("route-result")).not.toBeInTheDocument();
  });

  it("keeps the fixed starting location unchanged", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("optimize-route"));

    expect(screen.getByTestId("fixed-start")).toHaveTextContent("Depot");
    expect(screen.getByTestId("route-stops")).toHaveTextContent("Start: Depot");
  });
});
