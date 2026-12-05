import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  App,
  findPath,
  isPointBlocked,
  routeOrthogonalEdge,
  simplifyPath,
} from "../src/App.jsx";

describe("Diagram Edge Routing Engine", () => {
  it("renders the diagram, routing controls, and connector status", () => {
    render(<App />);

    expect(
      screen.getByRole("heading", { name: "Diagram Edge Routing Engine" }),
    ).toBeInTheDocument();

    expect(screen.getByLabelText("Source handle")).toBeInTheDocument();
    expect(screen.getByLabelText("Target handle")).toBeInTheDocument();
    expect(screen.getByLabelText("Obstacle clearance")).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: "Route all connectors" }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("img", { name: "Orthogonal connector diagram" }),
    ).toBeInTheDocument();

    expect(screen.getByRole("status")).toBeInTheDocument();
  });

  it("allows selecting a connector and changing its source handle", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(
      screen.getByRole("button", {
        name: "Select connector Start to Parse input",
      }),
    );

    const sourceHandle = screen.getByLabelText("Source handle");
    await user.selectOptions(sourceHandle, "Right");

    expect(sourceHandle).toHaveValue("Right");
    expect(screen.getByText("Right", { selector: "p" })).toBeInTheDocument();
  });

  it("allows changing the target handle", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(
      screen.getByRole("button", {
        name: "Select connector Parse input to Cache",
      }),
    );

    const targetHandle = screen.getByLabelText("Target handle");
    await user.selectOptions(targetHandle, "Bottom");

    expect(targetHandle).toHaveValue("Bottom");
  });

  it("resets selected connector handles to automatic mode", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(screen.getByLabelText("Source handle"), "Left");
    await user.click(screen.getByRole("button", { name: "Reset handles" }));

    expect(screen.getByLabelText("Source handle")).toHaveValue("Auto");
    expect(screen.getByLabelText("Target handle")).toHaveValue("Auto");
  });

  it("recalculates connectors when Route all connectors is clicked", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(
      screen.getByRole("button", { name: "Route all connectors" }),
    );

    expect(screen.getByRole("status")).toBeInTheDocument();
  });

  it("finds an orthogonal path when no obstacle blocks the route", () => {
    const path = findPath({ x: 100, y: 100 }, { x: 200, y: 100 }, []);

    expect(path).not.toBeNull();
    expect(path[0]).toEqual({ x: 100, y: 100 });
    expect(path[path.length - 1]).toEqual({ x: 200, y: 100 });

    for (let index = 1; index < path.length; index += 1) {
      const previous = path[index - 1];
      const current = path[index];

      expect(previous.x === current.x || previous.y === current.y).toBe(true);
    }
  });

  it("detects points inside inflated node obstacles", () => {
    const obstacles = [{ id: "obstacle", x: 200, y: 200 }];

    expect(isPointBlocked({ x: 260, y: 240 }, obstacles)).toBe(true);

    expect(isPointBlocked({ x: 350, y: 350 }, obstacles)).toBe(false);
  });

  it("routes around an intermediate node obstacle", () => {
    const nodes = [
      { id: "source", x: 40, y: 250 },
      { id: "obstacle", x: 350, y: 230 },
      { id: "target", x: 700, y: 250 },
    ];

    const route = routeOrthogonalEdge(
      { id: "edge-1", source: "source", target: "target" },
      nodes,
    );

    expect(route.failed).toBe(false);
    expect(route.points.length).toBeGreaterThan(2);

    const obstacle = nodes[1];

    route.points.forEach((point, index) => {
      if (index === 0 || index === route.points.length - 1) return;

      expect(isPointBlocked(point, [obstacle])).toBe(false);
    });

    for (let index = 1; index < route.points.length; index += 1) {
      const previous = route.points[index - 1];
      const current = route.points[index];

      expect(previous.x === current.x || previous.y === current.y).toBe(true);
    }
  });

  it("simplifies collinear points without changing endpoints", () => {
    const simplified = simplifyPath([
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 20, y: 0 },
      { x: 20, y: 10 },
      { x: 20, y: 20 },
    ]);

    expect(simplified).toEqual([
      { x: 0, y: 0 },
      { x: 20, y: 0 },
      { x: 20, y: 20 },
    ]);
  });

  it("reports failure for missing or invalid endpoints", () => {
    const route = routeOrthogonalEdge(
      { id: "invalid", source: "missing", target: "target" },
      [{ id: "target", x: 300, y: 200 }],
    );

    expect(route.failed).toBe(true);
    expect(route.points).toEqual([]);
  });
});
