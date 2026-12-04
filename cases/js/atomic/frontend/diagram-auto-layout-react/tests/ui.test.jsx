import React from "react";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  App,
  getLayeredLayout,
  getForceLayout,
  getHierarchicalLayout,
  countEdgeCrossings,
} from "../src/App.jsx";

const nodes = [
  { id: "a", label: "A" },
  { id: "b", label: "B" },
  { id: "c", label: "C" },
  { id: "d", label: "D" },
];

const edges = [
  { source: "a", target: "b" },
  { source: "a", target: "c" },
  { source: "b", target: "d" },
  { source: "c", target: "d" },
];

describe("Automatic Diagram Layout", () => {
  it("renders the diagram and its layout controls", () => {
    render(<App />);

    expect(
      screen.getByRole("heading", { name: "Automatic Diagram Layout" }),
    ).toBeInTheDocument();

    expect(screen.getByLabelText("Layout algorithm")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Rearrange" }),
    ).toBeInTheDocument();

    expect(screen.getByText(/Show edge crossings:/)).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "Layered graph layout" }),
    ).toBeInTheDocument();
  });

  it("switches between all three layout algorithms", async () => {
    const user = userEvent.setup();
    render(<App />);

    const selector = screen.getByLabelText("Layout algorithm");

    await user.selectOptions(selector, "Force-directed");
    expect(
      screen.getByRole("img", { name: "Force-directed graph layout" }),
    ).toBeInTheDocument();

    await user.selectOptions(selector, "Hierarchical");
    expect(
      screen.getByRole("img", { name: "Hierarchical graph layout" }),
    ).toBeInTheDocument();

    await user.selectOptions(selector, "Layered");
    expect(
      screen.getByRole("img", { name: "Layered graph layout" }),
    ).toBeInTheDocument();
  });

  it("shows the selected node and its connections", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Input Data node" }));

    expect(
      screen.getByText("Input Data", { selector: "p" }),
    ).toBeInTheDocument();
    expect(screen.getByText("input", { selector: "p" })).toBeInTheDocument();
    expect(screen.getAllByText("Validate").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Authenticate").length).toBeGreaterThan(0);
  });

  it("keeps the selected node when changing algorithms", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Database node" }));

    await user.selectOptions(
      screen.getByLabelText("Layout algorithm"),
      "Force-directed",
    );

    expect(screen.getByText("Database", { selector: "p" })).toBeInTheDocument();
    expect(screen.getByText("database", { selector: "p" })).toBeInTheDocument();
  });

  it("recalculates the layout when Rearrange is clicked", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(
      screen.getByLabelText("Layout algorithm"),
      "Hierarchical",
    );

    await user.click(screen.getByRole("button", { name: "Rearrange" }));

    expect(
      screen.getByRole("img", { name: "Hierarchical graph layout" }),
    ).toBeInTheDocument();
  });

  it("returns positions for every node from each layout algorithm", () => {
    const layered = getLayeredLayout(nodes, edges);
    const force = getForceLayout(nodes, edges);
    const hierarchical = getHierarchicalLayout(nodes, edges);

    nodes.forEach((node) => {
      for (const layout of [layered, force, hierarchical]) {
        expect(layout[node.id]).toBeDefined();
        expect(Number.isFinite(layout[node.id].x)).toBe(true);
        expect(Number.isFinite(layout[node.id].y)).toBe(true);
      }
    });
  });

  it("produces deterministic force-directed positions", () => {
    const first = getForceLayout(nodes, edges);
    const second = getForceLayout(nodes, edges);

    expect(second).toEqual(first);
  });

  it("counts intersecting edge pairs without counting shared endpoints", () => {
    const crossingEdges = [
      { source: "a", target: "b" },
      { source: "c", target: "d" },
    ];

    const crossingPositions = {
      a: { x: 0, y: 0 },
      b: { x: 100, y: 100 },
      c: { x: 0, y: 100 },
      d: { x: 100, y: 0 },
    };

    expect(countEdgeCrossings(crossingEdges, crossingPositions)).toBe(1);

    const sharedEndpointEdges = [
      { source: "a", target: "b" },
      { source: "a", target: "c" },
    ];

    expect(
      countEdgeCrossings(sharedEndpointEdges, {
        a: { x: 0, y: 0 },
        b: { x: 100, y: 100 },
        c: { x: 100, y: 0 },
      }),
    ).toBe(0);
  });
});
