import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

describe("Diagram Export and Print Engine", () => {
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => "blob:diagram-export");
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders the complete diagram with its labels", () => {
    render(<App />);

    const diagram = screen.getByRole("region", {
      name: "Complete diagram",
    });

    expect(
      within(diagram).getByRole("img", {
        name: "Complete diagram preview",
      }),
    ).toBeTruthy();

    expect(within(diagram).getByText("User Request")).toBeTruthy();
    expect(within(diagram).getByText("API Gateway")).toBeTruthy();
    expect(within(diagram).getByText("Authentication")).toBeTruthy();
    expect(within(diagram).getByText("Client Response")).toBeTruthy();
  });

  it("provides A4 and Letter paper sizes", () => {
    render(<App />);

    const paperSelect = screen.getByRole("combobox", {
      name: "Paper size",
    });

    expect(paperSelect.value).toBe("A4");
    expect(screen.getByRole("option", { name: "Letter" })).toBeTruthy();
  });

  it("provides portrait and landscape orientations", () => {
    render(<App />);

    const orientationSelect = screen.getByRole("combobox", {
      name: "Orientation",
    });

    expect(orientationSelect.value).toBe("Portrait");
    expect(screen.getByRole("option", { name: "Landscape" })).toBeTruthy();
  });

  it("generates multiple print pages for the large diagram", () => {
    render(<App />);

    expect(
      screen.getByRole("region", { name: "Print summary" }).textContent,
    ).toMatch(/Pages:\s*3/);

    expect(
      screen.getByRole("region", { name: "Print pages" }).children.length,
    ).toBe(3);
  });

  it("recalculates page count when paper size changes", () => {
    render(<App />);

    fireEvent.change(screen.getByRole("combobox", { name: "Paper size" }), {
      target: { value: "Letter" },
    });

    expect(
      screen.getByRole("region", { name: "Print summary" }).textContent,
    ).toMatch(/Pages:\s*6/);
  });

  it("recalculates page count when orientation changes", () => {
    render(<App />);

    fireEvent.change(screen.getByRole("combobox", { name: "Orientation" }), {
      target: { value: "Landscape" },
    });

    expect(
      screen.getByRole("region", { name: "Print summary" }).textContent,
    ).toMatch(/Pages:\s*4/);
  });

  it("renders an SVG viewport for every print page", () => {
    render(<App />);

    const printPages = screen.getByRole("region", {
      name: "Print pages",
    });

    expect(printPages.querySelectorAll("svg")).toHaveLength(3);
  });

  it("preserves diagram labels in the print page SVGs", () => {
    render(<App />);

    const printPages = screen.getByRole("region", {
      name: "Print pages",
    });

    const labels = Array.from(printPages.querySelectorAll("svg text")).map(
      (element) => element.textContent,
    );

    expect(labels).toContain("User Request");
    expect(labels).toContain("API Gateway");
    expect(labels).toContain("Client Response");
  });

  it("exports the complete diagram as an SVG file", () => {
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});

    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Export SVG" }));

    expect(URL.createObjectURL).toHaveBeenCalledWith(expect.any(Blob));
    expect(clickSpy).toHaveBeenCalled();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:diagram-export");
    expect(screen.getByText("SVG export completed.")).toBeTruthy();
  });

  it("invokes the browser print dialog", () => {
    const printSpy = vi.fn();

    Object.defineProperty(window, "print", {
      configurable: true,
      value: printSpy,
    });

    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Print" }));

    expect(printSpy).toHaveBeenCalledOnce();
  });

  it("does not change the complete diagram when print settings change", () => {
    render(<App />);

    const diagram = screen.getByRole("img", {
      name: "Complete diagram preview",
    });

    const originalViewBox = diagram.getAttribute("viewBox");
    const originalLabels = diagram.querySelectorAll("text").length;

    fireEvent.change(screen.getByRole("combobox", { name: "Paper size" }), {
      target: { value: "Letter" },
    });

    fireEvent.change(screen.getByRole("combobox", { name: "Orientation" }), {
      target: { value: "Landscape" },
    });

    expect(diagram.getAttribute("viewBox")).toBe(originalViewBox);
    expect(diagram.querySelectorAll("text")).toHaveLength(originalLabels);
  });
});
