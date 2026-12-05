import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App } from "../src/App.jsx";

describe("virtualized-content", () => {
  it("renders the content browser and initial items", () => {
    render(<App />);

    expect(screen.getByTestId("content-browser")).toBeInTheDocument();
    expect(screen.getByTestId("content-viewport")).toBeInTheDocument();
    expect(screen.getByTestId("content-count")).toHaveTextContent("60");

    expect(screen.getAllByTestId("content-item").length).toBeLessThan(60);
  });

  it("supports switching between layouts", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("layout-grid"));

    expect(screen.getByTestId("content-grid")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("layout-masonry"));

    expect(screen.getByTestId("content-masonry")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("layout-list"));

    expect(screen.getByTestId("content-list")).toBeInTheDocument();
  });

  it("loads more content when scrolling near the end", async () => {
    render(<App />);

    const viewport = screen.getByTestId("content-viewport");

    Object.defineProperty(viewport, "scrollHeight", {
      configurable: true,
      value: 12000,
    });

    Object.defineProperty(viewport, "clientHeight", {
      configurable: true,
      value: 620,
    });

    viewport.scrollTop = 11500;
    fireEvent.scroll(viewport);

    await waitFor(() => {
      expect(screen.getByTestId("content-count")).toHaveTextContent("110");
    });
  });

  it("supports keyboard navigation", () => {
    render(<App />);

    const viewport = screen.getByTestId("content-viewport");

    fireEvent.keyDown(viewport, { key: "ArrowDown" });

    expect(document.activeElement).toHaveAttribute("tabindex", "0");
  });

  it("supports selecting an item", () => {
    render(<App />);

    const firstItem = screen.getByRole("button", {
      name: "Content Item 1",
    });

    fireEvent.click(firstItem);

    expect(firstItem).toHaveAttribute("data-selected", "true");
  });

  it("does not render the entire collection at once", () => {
    render(<App />);

    expect(screen.getAllByTestId("content-item").length).toBeLessThan(60);
  });
});
