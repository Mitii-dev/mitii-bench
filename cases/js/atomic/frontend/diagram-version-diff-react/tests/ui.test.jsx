import React from "react";
import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  App,
  compareDiagrams,
  getChangeTypes,
  getEdgeChanges,
  getNodeChanges,
} from "../src/App.jsx";

const before = {
  nodes: [
    { id: "a", label: "Alpha", x: 10, y: 10, width: 100, height: 60 },
    { id: "b", label: "Beta", x: 200, y: 10, width: 100, height: 60 },
    { id: "c", label: "Gamma", x: 400, y: 10, width: 100, height: 60 },
  ],
  edges: [
    { id: "e1", source: "a", target: "b" },
    { id: "e2", source: "b", target: "c" },
    { id: "e3", source: "a", target: "c" },
  ],
};

const after = {
  nodes: [
    { id: "a", label: "Alpha", x: 30, y: 10, width: 100, height: 60 },
    { id: "b", label: "Beta Updated", x: 200, y: 10, width: 120, height: 60 },
    { id: "d", label: "Delta", x: 400, y: 200, width: 100, height: 60 },
  ],
  edges: [
    { id: "e1", source: "a", target: "b" },
    { id: "e2", source: "a", target: "b" },
    { id: "e4", source: "b", target: "d" },
  ],
};

describe("Diagram Version Comparison", () => {
  it("renders both revisions, summary, and legend", () => {
    render(<App />);

    expect(
      screen.getByRole("img", { name: "Revision 1.0 diagram" }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("img", { name: "Revision 2.0 diagram" }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("region", { name: "Change summary" }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("region", { name: "Change legend" }),
    ).toBeInTheDocument();
  });

  it("detects added, removed, moved, and modified nodes", () => {
    const changes = getNodeChanges(before.nodes, after.nodes);
    const byId = Object.fromEntries(changes.map((item) => [item.id, item]));

    expect(byId.a.changes).toContain("Moved");
    expect(byId.b.changes).toContain("Modified");
    expect(byId.c.changes).toContain("Removed");
    expect(byId.d.changes).toContain("Added");
  });

  it("detects added, removed, and modified edges", () => {
    const changes = getEdgeChanges(before.edges, after.edges);
    const byId = Object.fromEntries(changes.map((item) => [item.id, item]));

    expect(byId.e1.changes).toEqual([]);
    expect(byId.e2.changes).toContain("Modified");
    expect(byId.e3.changes).toContain("Removed");
    expect(byId.e4.changes).toContain("Added");
  });

  it("detects multiple change types on a single node", () => {
    expect(
      getChangeTypes(
        { x: 10, y: 10, label: "Old", width: 100, height: 60 },
        { x: 20, y: 10, label: "New", width: 120, height: 60 },
      ),
    ).toEqual(["Moved", "Modified"]);
  });

  it("does not classify unchanged nodes or edges as changed", () => {
    const unchangedNode = getChangeTypes(
      { x: 10, y: 10, label: "Alpha", width: 100, height: 60 },
      { x: 10, y: 10, label: "Alpha", width: 100, height: 60 },
    );

    const unchangedEdge = getEdgeChanges(
      [{ id: "e1", source: "a", target: "b" }],
      [{ id: "e1", source: "a", target: "b" }],
    );

    expect(unchangedNode).toEqual([]);
    expect(unchangedEdge[0].changes).toEqual([]);
  });

  it("calculates summary counts from revision data", () => {
    const result = compareDiagrams(before, after);

    expect(result.counts).toEqual({
      addedNodes: 1,
      removedNodes: 1,
      movedNodes: 1,
      modifiedNodes: 1,
      addedEdges: 1,
      removedEdges: 1,
      modifiedEdges: 1,
    });
  });

  it("filters the change list to added entities", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Added" }));

    const list = screen.getByRole("region", { name: "Change list" });

    expect(within(list).getAllByText(/queue/i).length).toBeGreaterThan(0);
    expect(within(list).queryByText(/cache/i)).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Added", pressed: true }),
    ).toBeInTheDocument();
  });

  it("filters moved nodes and displays their before and after positions", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Moved" }));

    const list = screen.getByRole("region", { name: "Change list" });
    await user.click(within(list).getByRole("button", { name: /api/i }));

    const details = screen.getByRole("region", { name: "Change details" });

    expect(within(details).getByText("Node · api")).toBeInTheDocument();
    expect(within(details).getByText("Position: 250, 80")).toBeInTheDocument();
    expect(within(details).getByText("Position: 300, 80")).toBeInTheDocument();
  });

  it("displays before and after values for modified nodes", async () => {
    const user = userEvent.setup();
    render(<App />);

    const list = screen.getByRole("region", { name: "Change list" });
    await user.click(
      within(list).getByRole("button", {
        name: /auth\s*·\s*identity service/i,
      }),
    );

    const details = screen.getByRole("region", { name: "Change details" });

    expect(
      within(details).getByText(/Label:\s*Authentication/),
    ).toBeInTheDocument();
    expect(within(details).getByText("Identity Service")).toBeInTheDocument();
  });

  it("displays changed source and target for modified edges", async () => {
    const user = userEvent.setup();
    render(<App />);

    const list = screen.getByRole("region", { name: "Change list" });
    await user.click(within(list).getByRole("button", { name: /e7/i }));

    const details = screen.getByRole("region", { name: "Change details" });

    expect(within(details).getAllByText("Source: api").length).toBeGreaterThan(
      0,
    );
    expect(within(details).getByText("Target: auth")).toBeInTheDocument();
    expect(within(details).getByText("Target: database")).toBeInTheDocument();
  });

  it("restores all changes when All changes is selected", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Removed" }));
    await user.click(screen.getByRole("button", { name: "All changes" }));

    const list = screen.getByRole("region", { name: "Change list" });

    expect(within(list).getAllByText(/queue/i).length).toBeGreaterThan(0);
    expect(within(list).getAllByText(/cache/i).length).toBeGreaterThan(0);
    expect(
      screen.getByRole("button", { name: "All changes", pressed: true }),
    ).toBeInTheDocument();
  });
});
