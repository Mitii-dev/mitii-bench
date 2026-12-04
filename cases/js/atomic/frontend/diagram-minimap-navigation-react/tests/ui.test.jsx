import React from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App, clampViewport, getViewportSize } from "../src/App.jsx";

describe("Diagram Minimap Navigation", () => {
  it("renders the main canvas, minimap, and zoom controls", () => {
    render(<App />);

    expect(
      screen.getByRole("heading", { name: "Diagram Minimap Navigation" }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("img", { name: "Main diagram canvas" }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("application", { name: "Diagram minimap" }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("slider", { name: "Current viewport" }),
    ).toBeInTheDocument();

    expect(screen.getByRole("button", { name: "Zoom in" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Zoom out" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Reset view" }),
    ).toBeInTheDocument();
  });

  it("zooms in and updates the viewport dimensions", async () => {
    const user = userEvent.setup();
    render(<App />);

    const canvas = screen.getByRole("img", {
      name: "Main diagram canvas",
    });

    const initialViewBox = canvas.getAttribute("viewBox");

    await user.click(screen.getByRole("button", { name: "Zoom in" }));

    expect(screen.getByText("Zoom: 120%")).toBeInTheDocument();
    expect(canvas.getAttribute("viewBox")).not.toBe(initialViewBox);
  });

  it("zooms out and shows more of the diagram", async () => {
    const user = userEvent.setup();
    render(<App />);

    const canvas = screen.getByRole("img", {
      name: "Main diagram canvas",
    });

    const initialViewBox = canvas.getAttribute("viewBox");

    await user.click(screen.getByRole("button", { name: "Zoom out" }));

    expect(screen.getByText("Zoom: 80%")).toBeInTheDocument();
    expect(canvas.getAttribute("viewBox")).not.toBe(initialViewBox);
  });

  it("resets zoom and viewport position", async () => {
    const user = userEvent.setup();
    render(<App />);

    const canvas = screen.getByRole("img", {
      name: "Main diagram canvas",
    });

    const initialViewBox = canvas.getAttribute("viewBox");

    await user.click(screen.getByRole("button", { name: "Zoom in" }));
    await user.click(screen.getByRole("button", { name: "Reset view" }));

    expect(screen.getByText("Zoom: 100%")).toBeInTheDocument();
    expect(canvas.getAttribute("viewBox")).toBe(initialViewBox);
  });

  it("moves the viewport when the minimap is clicked", () => {
    render(<App />);

    const minimap = screen.getByRole("application", {
      name: "Diagram minimap",
    });

    const canvas = screen.getByRole("img", {
      name: "Main diagram canvas",
    });

    vi.spyOn(minimap, "getBoundingClientRect").mockReturnValue({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      right: 270,
      bottom: 180,
      width: 270,
      height: 180,
      toJSON: () => ({}),
    });

    const initialViewBox = canvas.getAttribute("viewBox");

    fireEvent.pointerDown(minimap, {
      clientX: 200,
      clientY: 100,
      pointerId: 1,
    });

    fireEvent.pointerUp(minimap, { pointerId: 1 });

    expect(canvas.getAttribute("viewBox")).not.toBe(initialViewBox);
  });

  it("supports dragging the minimap viewport", () => {
    render(<App />);

    const minimap = screen.getByRole("application", {
      name: "Diagram minimap",
    });

    const canvas = screen.getByRole("img", {
      name: "Main diagram canvas",
    });

    vi.spyOn(minimap, "getBoundingClientRect").mockReturnValue({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      right: 270,
      bottom: 180,
      width: 270,
      height: 180,
      toJSON: () => ({}),
    });

    const initialViewBox = canvas.getAttribute("viewBox");

    // This point is inside the initial viewport rectangle.
    fireEvent.pointerDown(minimap, {
      clientX: 100,
      clientY: 70,
      pointerId: 1,
    });

    fireEvent.pointerMove(minimap, {
      clientX: 150,
      clientY: 90,
      pointerId: 1,
    });

    fireEvent.pointerUp(minimap, { pointerId: 1 });

    expect(canvas.getAttribute("viewBox")).not.toBe(initialViewBox);
  });

  it("supports keyboard navigation of the viewport", () => {
    render(<App />);

    const viewport = screen.getByRole("slider", {
      name: "Current viewport",
    });

    const canvas = screen.getByRole("img", {
      name: "Main diagram canvas",
    });

    const initialViewBox = canvas.getAttribute("viewBox");

    fireEvent.keyDown(viewport, { key: "ArrowRight" });

    expect(canvas.getAttribute("viewBox")).not.toBe(initialViewBox);
  });

  it("clamps the viewport inside the diagram boundaries", () => {
    expect(clampViewport(-100, -100, 1)).toEqual({
      x: 0,
      y: 0,
    });

    const result = clampViewport(5000, 5000, 1);
    const size = getViewportSize(1);

    expect(result.x).toBe(1800 - size.width);
    expect(result.y).toBe(1200 - size.height);
  });

  it("enforces minimum and maximum zoom levels", async () => {
    const user = userEvent.setup();
    render(<App />);

    const zoomIn = screen.getByRole("button", { name: "Zoom in" });
    const zoomOut = screen.getByRole("button", { name: "Zoom out" });

    for (let index = 0; index < 12; index += 1) {
      await user.click(zoomIn);
    }

    expect(screen.getByText("Zoom: 250%")).toBeInTheDocument();
    expect(zoomIn).toBeDisabled();

    for (let index = 0; index < 12; index += 1) {
      await user.click(zoomOut);
    }

    expect(screen.getByText("Zoom: 60%")).toBeInTheDocument();
    expect(zoomOut).toBeDisabled();
  });
});
