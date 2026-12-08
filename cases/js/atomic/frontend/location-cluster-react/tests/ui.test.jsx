import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

afterEach(() => {
  cleanup();
});

describe("Map Marker Clustering Explorer", () => {
  it("renders the map and initial location clusters", () => {
    render(<App />);

    expect(screen.getByTestId("map-viewport")).toBeInTheDocument();

    const clusters = screen.getAllByTestId("map-cluster");

    expect(clusters.length).toBeGreaterThan(0);
    expect(Number(screen.getByTestId("visible-count").textContent)).toBe(18);
    expect(Number(screen.getByTestId("cluster-count").textContent)).toBe(
      clusters.length,
    );
  });

  it("expands a cluster by zooming into its location", async () => {
    const user = userEvent.setup();
    render(<App />);

    const initialViewport = screen.getByTestId("map-viewport");
    const initialCenterX = initialViewport.getAttribute("data-center-x");
    const initialCenterY = initialViewport.getAttribute("data-center-y");

    await user.click(screen.getAllByTestId("map-cluster")[0]);

    expect(screen.getByTestId("zoom-level")).toHaveTextContent("2×");
    expect(screen.getByTestId("map-viewport").getAttribute("data-zoom")).toBe(
      "2",
    );
    expect(
      screen.getByTestId("map-viewport").getAttribute("data-center-x") !==
        initialCenterX ||
        screen.getByTestId("map-viewport").getAttribute("data-center-y") !==
          initialCenterY,
    ).toBe(true);
  });

  it("filters locations by category", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(screen.getByTestId("category-filter"), "Parks");

    expect(screen.getByTestId("category-filter")).toHaveValue("Parks");
    expect(screen.getByTestId("visible-count")).toHaveTextContent("6");

    await user.selectOptions(screen.getByTestId("category-filter"), "Transit");

    expect(screen.getByTestId("category-filter")).toHaveValue("Transit");
    expect(screen.getByTestId("visible-count")).toHaveTextContent("5");
  });

  it("restores all locations when the All filter is selected", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(screen.getByTestId("category-filter"), "Food");
    expect(screen.getByTestId("visible-count")).toHaveTextContent("7");

    await user.selectOptions(screen.getByTestId("category-filter"), "All");
    expect(screen.getByTestId("visible-count")).toHaveTextContent("18");
  });

  it("zooms in and out within the supported range", async () => {
    const user = userEvent.setup();
    render(<App />);

    const zoomIn = screen.getByTestId("zoom-in");
    const zoomOut = screen.getByTestId("zoom-out");

    await user.click(zoomIn);
    expect(screen.getByTestId("zoom-level")).toHaveTextContent("2×");

    await user.click(zoomOut);
    expect(screen.getByTestId("zoom-level")).toHaveTextContent("1×");

    expect(zoomOut).toBeDisabled();

    await user.click(zoomIn);
    await user.click(zoomIn);
    await user.click(zoomIn);
    await user.click(zoomIn);

    expect(screen.getByTestId("zoom-level")).toHaveTextContent("4×");
    expect(zoomIn).toBeDisabled();
  });

  it("updates the viewport when panning in each direction", async () => {
    const user = userEvent.setup();
    render(<App />);

    const viewport = screen.getByTestId("map-viewport");

    const initialX = Number(viewport.getAttribute("data-center-x"));
    const initialY = Number(viewport.getAttribute("data-center-y"));

    await user.click(screen.getByTestId("pan-east"));
    expect(Number(viewport.getAttribute("data-center-x"))).toBeGreaterThan(
      initialX,
    );

    await user.click(screen.getByTestId("pan-west"));
    expect(Number(viewport.getAttribute("data-center-x"))).toBe(initialX);

    await user.click(screen.getByTestId("pan-south"));
    expect(Number(viewport.getAttribute("data-center-y"))).toBeGreaterThan(
      initialY,
    );

    await user.click(screen.getByTestId("pan-north"));
    expect(Number(viewport.getAttribute("data-center-y"))).toBe(initialY);
  });

  it("recalculates visible locations after zooming", async () => {
    const user = userEvent.setup();
    render(<App />);

    const initialVisibleCount = Number(
      screen.getByTestId("visible-count").textContent,
    );

    await user.click(screen.getByTestId("zoom-in"));

    const updatedVisibleCount = Number(
      screen.getByTestId("visible-count").textContent,
    );

    expect(updatedVisibleCount).toBeLessThan(initialVisibleCount);
  });

  it("resets zoom and viewport to their initial values", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("zoom-in"));
    await user.click(screen.getByTestId("pan-east"));

    await user.click(screen.getByRole("button", { name: /reset viewport/i }));

    const viewport = screen.getByTestId("map-viewport");

    expect(viewport).toHaveAttribute("data-center-x", "50");
    expect(viewport).toHaveAttribute("data-center-y", "50");
    expect(viewport).toHaveAttribute("data-zoom", "1");
    expect(screen.getByTestId("zoom-level")).toHaveTextContent("1×");
  });
});
