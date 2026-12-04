import React from "react";
import { afterEach, describe, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { App, createTreeData, flattenVisibleTree } from "../src/App.jsx";

afterEach(() => {
  cleanup();
});

describe("Virtual tree data", () => {
  it("creates a large hierarchical dataset with unique IDs", () => {
    const tree = createTreeData();
    const ids = [];

    function visit(nodes) {
      nodes.forEach((node) => {
        ids.push(node.id);
        visit(node.children);
      });
    }

    visit(tree);

    expect(ids.length).toBeGreaterThanOrEqual(500);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("flattens only nodes whose ancestors are expanded", () => {
    const tree = createTreeData();
    const expanded = new Set(["group-1"]);

    const rows = flattenVisibleTree(tree, expanded);

    expect(rows[0]).toMatchObject({
      id: "group-1",
      level: 1,
      hasChildren: true,
      expanded: true,
    });

    expect(rows.some((row) => row.id === "folder-1-1")).toBe(true);
    expect(rows.some((row) => row.id === "item-1-1-1")).toBe(false);
  });

  it("includes descendants after their parent is expanded", () => {
    const tree = createTreeData();
    const expanded = new Set(["group-1", "folder-1-1"]);

    const rows = flattenVisibleTree(tree, expanded);

    expect(rows.some((row) => row.id === "item-1-1-1")).toBe(true);
    expect(rows.find((row) => row.id === "item-1-1-1").level).toBe(3);
  });
});

describe("Accessible virtual tree UI", () => {
  it("renders a tree with accessible tree semantics", () => {
    render(<App />);

    expect(screen.getByTestId("virtual-tree")).toBeInTheDocument();

    const tree = screen.getByRole("tree", {
      name: "Workspace files and folders",
    });

    expect(tree).toBeInTheDocument();
    expect(screen.getByTestId("tree-viewport")).toBeInTheDocument();

    const firstRow = screen.getByTestId("tree-row-group-1");

    expect(firstRow).toHaveAttribute("role", "treeitem");
    expect(firstRow).toHaveAttribute("aria-level", "1");
    expect(firstRow).toHaveAttribute("aria-expanded", "true");
    expect(firstRow).toHaveAttribute("tabindex", "0");
  });

  it("renders a small window instead of every visible tree node", () => {
    render(<App />);

    const tree = screen.getByRole("tree");
    const rows = within(tree).getAllByRole("treeitem");

    expect(rows.length).toBeLessThanOrEqual(20);
    expect(rows.length).toBeLessThan(45);
    expect(screen.getByTestId("tree-summary")).toHaveTextContent(
      "45 visible nodes",
    );
  });

  it("expands a parent and reveals its children", () => {
    render(<App />);

    expect(screen.queryByTestId("tree-row-item-1-1-1")).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId("tree-toggle-folder-1-1"));

    expect(screen.getByTestId("tree-row-item-1-1-1")).toBeInTheDocument();

    expect(screen.getByTestId("tree-row-folder-1-1")).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  it("collapses a parent and hides its descendants", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("tree-toggle-folder-1-1"));

    expect(screen.getByTestId("tree-row-item-1-1-1")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("tree-toggle-folder-1-1"));

    expect(screen.queryByTestId("tree-row-item-1-1-1")).not.toBeInTheDocument();
  });

  it("expands all and collapses all nodes", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("expand-all"));

    expect(screen.getByTestId("tree-summary")).toHaveTextContent(
      "525 visible nodes",
    );

    const tree = screen.getByRole("tree");
    expect(within(tree).getAllByRole("treeitem").length).toBeLessThanOrEqual(
      20,
    );

    fireEvent.click(screen.getByTestId("collapse-all"));

    expect(screen.getByTestId("tree-summary")).toHaveTextContent(
      "5 visible nodes",
    );

    expect(screen.queryByTestId("tree-row-folder-1-1")).not.toBeInTheDocument();
  });

  it("selects a node when clicked without changing expansion", () => {
    render(<App />);

    const folder = screen.getByTestId("tree-row-folder-1-1");

    fireEvent.click(folder);

    expect(screen.getByTestId("selected-node")).toHaveTextContent("Folder 1.1");

    expect(folder).toHaveAttribute("aria-selected", "true");
    expect(folder).toHaveAttribute("aria-expanded", "false");
  });

  it("supports Home and End navigation", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("expand-all"));

    fireEvent.keyDown(screen.getByTestId("tree-row-group-1"), {
      key: "End",
    });

    expect(screen.getByTestId("tree-row-item-5-8-12")).toHaveAttribute(
      "tabindex",
      "0",
    );

    fireEvent.keyDown(screen.getByTestId("tree-row-item-5-8-12"), {
      key: "Home",
    });

    expect(screen.getByTestId("tree-row-group-1")).toHaveAttribute(
      "tabindex",
      "0",
    );
  });

  it("supports ArrowRight expansion and child navigation", () => {
    render(<App />);

    const firstFolder = screen.getByTestId("tree-row-folder-1-1");

    fireEvent.keyDown(firstFolder, { key: "ArrowRight" });

    expect(screen.getByTestId("tree-row-folder-1-1")).toHaveAttribute(
      "aria-expanded",
      "true",
    );

    fireEvent.keyDown(screen.getByTestId("tree-row-folder-1-1"), {
      key: "ArrowRight",
    });

    expect(screen.getByTestId("tree-row-item-1-1-1")).toHaveAttribute(
      "tabindex",
      "0",
    );
  });

  it("supports ArrowLeft collapse and parent navigation", () => {
    render(<App />);

    const folder = screen.getByTestId("tree-row-folder-1-1");

    fireEvent.keyDown(folder, { key: "ArrowRight" });

    expect(folder).toHaveAttribute("aria-expanded", "true");

    fireEvent.keyDown(folder, { key: "ArrowLeft" });

    expect(screen.queryByTestId("tree-row-item-1-1-1")).not.toBeInTheDocument();

    fireEvent.keyDown(folder, { key: "ArrowLeft" });

    expect(screen.getByTestId("tree-row-group-1")).toHaveAttribute(
      "tabindex",
      "0",
    );
  });

  it("supports Home and End navigation", () => {
    render(<App />);

    fireEvent.keyDown(screen.getByTestId("tree-row-group-1"), {
      key: "End",
    });

    const rows = screen.getAllByRole("treeitem");
    const lastVisibleId = rows[rows.length - 1].getAttribute("data-testid");

    expect(screen.getByTestId(lastVisibleId)).toHaveAttribute("tabindex", "0");

    fireEvent.keyDown(screen.getByTestId(lastVisibleId), {
      key: "Home",
    });

    expect(screen.getByTestId("tree-row-group-1")).toHaveAttribute(
      "tabindex",
      "0",
    );
  });

  it("selects the focused node with Enter and Space", () => {
    render(<App />);

    const first = screen.getByTestId("tree-row-group-1");

    fireEvent.keyDown(first, { key: "Enter" });

    expect(screen.getByTestId("selected-node")).toHaveTextContent(
      "Workspace 1",
    );

    fireEvent.keyDown(first, { key: " " });

    expect(screen.getByTestId("selected-node")).toHaveTextContent(
      "Workspace 1",
    );
  });

  it("keeps only one tree item in the tab order", () => {
    render(<App />);

    const tree = screen.getByRole("tree");
    const rows = within(tree).getAllByRole("treeitem");

    expect(
      rows.filter((row) => row.getAttribute("tabindex") === "0"),
    ).toHaveLength(1);
  });

  it("updates visible rows when the viewport scrolls", () => {
    render(<App />);

    const viewport = screen.getByTestId("tree-viewport");

    fireEvent.click(screen.getByTestId("expand-all"));

    const before = screen
      .getAllByRole("treeitem")
      .map((row) => row.getAttribute("data-testid"));

    viewport.scrollTop = 900;
    fireEvent.scroll(viewport);

    const after = screen
      .getAllByRole("treeitem")
      .map((row) => row.getAttribute("data-testid"));

    expect(after).not.toEqual(before);
    expect(after.length).toBeLessThanOrEqual(20);
  });

  it("preserves selection when a selected descendant becomes hidden", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("tree-toggle-folder-1-1"));

    fireEvent.click(screen.getByTestId("tree-row-item-1-1-1"));

    expect(screen.getByTestId("selected-node")).toHaveTextContent(
      "Document 1.1.1",
    );

    fireEvent.click(screen.getByTestId("tree-toggle-folder-1-1"));

    expect(screen.queryByTestId("tree-row-item-1-1-1")).not.toBeInTheDocument();

    expect(screen.getByTestId("selected-node")).toHaveTextContent(
      "Document 1.1.1",
    );
  });
});
