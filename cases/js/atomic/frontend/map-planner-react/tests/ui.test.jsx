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

function addCoordinate(lat, lng) {
  fireEvent.change(screen.getByTestId("latitude-input"), {
    target: { value: String(lat) },
  });
  fireEvent.change(screen.getByTestId("longitude-input"), {
    target: { value: String(lng) },
  });
  fireEvent.click(screen.getByTestId("add-coordinate-waypoint"));
}

function clickMap(x, y) {
  fireEvent.click(screen.getByTestId("map-surface"), {
    clientX: x,
    clientY: y,
  });
}

describe("Map Planner", () => {
  it("renders the map, marker clusters, and planning controls", () => {
    render(<App />);

    expect(screen.getByTestId("map-planner")).toBeInTheDocument();
    expect(screen.getByTestId("map-surface")).toBeInTheDocument();
    expect(screen.getAllByTestId("marker-cluster").length).toBeGreaterThan(0);
    expect(screen.getByTestId("route-mode")).toBeInTheDocument();
    expect(screen.getByTestId("geofence-mode")).toBeInTheDocument();
  });

  it("changes zoom level using the zoom controls", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("zoom-in"));
    expect(screen.getByText("Zoom: 2×")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("zoom-out"));
    expect(screen.getByText("Zoom: 1×")).toBeInTheDocument();
  });

  it("adds route waypoints by clicking the map", () => {
    render(<App />);

    clickMap(150, 150);
    clickMap(600, 300);

    expect(screen.getByTestId("waypoint-count")).toHaveTextContent("2");
    expect(screen.getByTestId("waypoint-list").children).toHaveLength(2);
  });

  it("adds waypoints using valid geographic coordinates", () => {
    render(<App />);

    addCoordinate(37.77, -122.45);
    addCoordinate(37.79, -122.4);

    expect(screen.getByTestId("waypoint-count")).toHaveTextContent("2");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("rejects coordinates outside the supported geographic bounds", () => {
    render(<App />);

    addCoordinate(40.71, -74.0);

    expect(screen.getByTestId("waypoint-count")).toHaveTextContent("0");
    expect(screen.getByRole("alert")).toHaveTextContent(
      /outside the supported map bounds|valid latitude and longitude/i,
    );
  });

  it("calculates route distance from waypoint coordinates", () => {
    render(<App />);

    addCoordinate(37.77, -122.45);
    addCoordinate(37.79, -122.4);

    expect(screen.getByTestId("route-distance")).not.toHaveTextContent(
      "Total distance: 0 m",
    );
    expect(screen.getByTestId("route-distance")).toHaveTextContent(
      /Total distance:/,
    );
  });

  it("reorders waypoints and updates their displayed order", () => {
    render(<App />);

    addCoordinate(37.77, -122.45);
    addCoordinate(37.79, -122.4);

    const list = screen.getByTestId("waypoint-list");
    const secondWaypoint = within(list).getByText("Waypoint 2");

    fireEvent.click(screen.getByRole("button", { name: "Move Waypoint 2 up" }));

    expect(list.children[0]).toContainElement(secondWaypoint);
  });

  it("removes a waypoint and updates the route count", () => {
    render(<App />);

    addCoordinate(37.77, -122.45);
    addCoordinate(37.79, -122.4);

    fireEvent.click(screen.getByRole("button", { name: "Remove Waypoint 1" }));

    expect(screen.getByTestId("waypoint-count")).toHaveTextContent("1");
    expect(screen.getByTestId("waypoint-list").children).toHaveLength(1);
  });

  it("draws and saves a geofence with three distinct map points", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("geofence-mode"));
    clickMap(100, 100);
    clickMap(400, 100);
    clickMap(250, 350);

    expect(screen.getByTestId("finish-geofence")).toBeEnabled();
    fireEvent.click(screen.getByTestId("finish-geofence"));

    expect(screen.getByTestId("geofence-status")).toHaveTextContent(
      "Geofence saved successfully.",
    );
    expect(screen.getByText("Saved geofences: 1")).toBeInTheDocument();
  });

  it("rejects an incomplete geofence", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("geofence-mode"));
    clickMap(100, 100);
    clickMap(400, 100);

    expect(screen.getByTestId("finish-geofence")).toBeDisabled();
    expect(screen.getByText("Saved geofences: 0")).toBeInTheDocument();
  });

  it("cancels an unfinished geofence drawing", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("geofence-mode"));
    clickMap(100, 100);
    clickMap(400, 100);

    fireEvent.click(screen.getByTestId("cancel-geofence"));

    expect(screen.getByTestId("geofence-status")).toHaveTextContent(
      "Geofence drawing cancelled.",
    );
    expect(screen.getByText("Draft points: 0")).toBeInTheDocument();
  });

  it("keeps existing route waypoints when switching planning modes", () => {
    render(<App />);

    addCoordinate(37.77, -122.45);
    fireEvent.click(screen.getByTestId("geofence-mode"));
    fireEvent.click(screen.getByTestId("route-mode"));

    expect(screen.getByTestId("waypoint-count")).toHaveTextContent("1");
  });
});
