import { describe, it, expect, afterEach } from "vitest";
import { render, screen, within, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

describe("Accessible Treeview", () => {
  afterEach(() => cleanup());

  async function setupTree() {
    const user = userEvent.setup();
    render(<App />);

    const tree = screen.getByRole("tree", {
      name: "Project files",
    });

    await user.tab();

    return { user, tree };
  }

  function getItem(tree, name) {
    return within(tree).getByRole("treeitem", { name });
  }

  it("exposes the hierarchy and correct initial expanded states", async () => {
    const { tree } = await setupTree();

    expect(getItem(tree, "Engineering")).toHaveAttribute(
      "aria-expanded",
      "true",
    );

    expect(getItem(tree, "Frontend")).toHaveAttribute("aria-expanded", "true");

    expect(getItem(tree, "Backend")).toHaveAttribute("aria-expanded", "true");

    expect(getItem(tree, "Design")).toHaveAttribute("aria-expanded", "false");

    expect(getItem(tree, "React")).not.toHaveAttribute("aria-expanded");

    expect(
      within(tree).queryByRole("treeitem", { name: "Research" }),
    ).not.toBeInTheDocument();
  });

  it("supports ArrowDown and ArrowUp navigation", async () => {
    const { user, tree } = await setupTree();

    const engineering = getItem(tree, "Engineering");

    expect(engineering).toHaveFocus();

    await user.keyboard("{ArrowDown}");
    expect(getItem(tree, "Frontend")).toHaveFocus();

    await user.keyboard("{ArrowDown}");
    expect(getItem(tree, "React")).toHaveFocus();

    await user.keyboard("{ArrowDown}");
    expect(getItem(tree, "Vue")).toHaveFocus();

    await user.keyboard("{ArrowUp}");
    expect(getItem(tree, "React")).toHaveFocus();

    await user.keyboard("{ArrowUp}");
    expect(getItem(tree, "Frontend")).toHaveFocus();
  });

  it("keeps focus within the tree at ArrowUp and ArrowDown boundaries", async () => {
    const { user, tree } = await setupTree();

    const engineering = getItem(tree, "Engineering");

    expect(engineering).toHaveFocus();

    await user.keyboard("{ArrowUp}");
    expect(engineering).toHaveFocus();

    await user.keyboard("{End}");
    const design = getItem(tree, "Design");

    expect(design).toHaveFocus();

    await user.keyboard("{ArrowDown}");
    expect(design).toHaveFocus();
  });

  it("supports Home and End navigation", async () => {
    const { user, tree } = await setupTree();

    await user.keyboard("{End}");
    expect(getItem(tree, "Design")).toHaveFocus();

    await user.keyboard("{Home}");
    expect(getItem(tree, "Engineering")).toHaveFocus();
  });

  it("expands a collapsed parent and keeps focus on it", async () => {
    const { user, tree } = await setupTree();

    const design = getItem(tree, "Design");

    await user.keyboard("{End}");
    expect(design).toHaveFocus();

    await user.keyboard("{ArrowRight}");

    expect(design).toHaveAttribute("aria-expanded", "true");
    expect(design).toHaveFocus();

    expect(getItem(tree, "Research")).toBeInTheDocument();
    expect(getItem(tree, "Visual Design")).toBeInTheDocument();
  });

  it("moves to the first child when ArrowRight is pressed on an expanded parent", async () => {
    const { user, tree } = await setupTree();

    await user.keyboard("{ArrowDown}");
    expect(getItem(tree, "Frontend")).toHaveFocus();

    await user.keyboard("{ArrowRight}");

    expect(getItem(tree, "React")).toHaveFocus();
  });

  it("collapses an expanded parent and keeps focus on it", async () => {
    const { user, tree } = await setupTree();

    await user.keyboard("{ArrowDown}");

    const frontend = getItem(tree, "Frontend");

    expect(frontend).toHaveAttribute("aria-expanded", "true");

    await user.keyboard("{ArrowLeft}");

    expect(frontend).toHaveAttribute("aria-expanded", "false");
    expect(frontend).toHaveFocus();

    expect(
      within(tree).queryByRole("treeitem", { name: "React" }),
    ).not.toBeInTheDocument();

    expect(
      within(tree).queryByRole("treeitem", { name: "Vue" }),
    ).not.toBeInTheDocument();
  });

  it("moves to the parent when ArrowLeft is pressed on a collapsed child", async () => {
    const { user, tree } = await setupTree();

    await user.keyboard("{ArrowDown}");
    await user.keyboard("{ArrowLeft}");

    expect(getItem(tree, "Engineering")).toHaveFocus();
  });

  it("does nothing when ArrowRight is pressed on a leaf item", async () => {
    const { user, tree } = await setupTree();

    await user.keyboard("{ArrowDown}");
    await user.keyboard("{ArrowRight}");

    const react = getItem(tree, "React");

    expect(react).toHaveFocus();

    await user.keyboard("{ArrowRight}");

    expect(react).toHaveFocus();
    expect(react).not.toHaveAttribute("aria-expanded");
  });

  it("moves focus to the parent when ArrowLeft is pressed on a leaf item", async () => {
    const { user, tree } = await setupTree();

    await user.keyboard("{ArrowDown}");
    await user.keyboard("{ArrowRight}");

    const react = getItem(tree, "React");
    expect(react).toHaveFocus();

    await user.keyboard("{ArrowLeft}");

    expect(getItem(tree, "Frontend")).toHaveFocus();
  });

  it("maintains a single Tab stop among visible tree items", async () => {
    const { tree } = await setupTree();

    const visibleItems = within(tree).getAllByRole("treeitem");

    const tabStops = visibleItems.filter((item) => item.tabIndex === 0);

    expect(tabStops).toHaveLength(1);
    expect(tabStops[0]).toHaveFocus();
  });
});
