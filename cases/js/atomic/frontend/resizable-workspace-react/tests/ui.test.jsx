import React from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

const STORAGE_KEY = "resizable-workspace-layout";

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  cleanup();
});

function mockWidth(element, width) {
  element.getBoundingClientRect = () => ({
    width,
    height: 580,
    top: 0,
    left: 0,
    right: width,
    bottom: 580,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  });
}

describe("Resizable workspace", () => {
  it("renders the three workspace panels", () => {
    render(<App />);

    expect(screen.getByTestId("workspace")).toBeInTheDocument();
    expect(screen.getByTestId("panel-navigation")).toBeInTheDocument();
    expect(screen.getByTestId("panel-editor")).toBeInTheDocument();
    expect(screen.getByTestId("panel-inspector")).toBeInTheDocument();
  });

  it("renders two nested accessible separators", () => {
    render(<App />);

    const navigationSeparator = screen.getByTestId("separator-nav-content");
    const inspectorSeparator = screen.getByTestId("separator-editor-inspector");

    expect(navigationSeparator).toHaveAttribute("role", "separator");
    expect(navigationSeparator).toHaveAttribute("aria-orientation", "vertical");
    expect(navigationSeparator).toHaveAttribute("aria-valuenow", "240");

    expect(inspectorSeparator).toHaveAttribute("role", "separator");
    expect(inspectorSeparator).toHaveAttribute("aria-orientation", "vertical");
    expect(inspectorSeparator).toHaveAttribute("aria-valuenow");
  });

  it("restores the default layout when storage is empty", () => {
    render(<App />);

    expect(screen.getByTestId("separator-nav-content")).toHaveAttribute(
      "aria-valuenow",
      "240",
    );

    expect(screen.getByTestId("separator-editor-inspector")).toHaveAttribute(
      "aria-valuenow",
    );

    expect(JSON.parse(localStorage.getItem(STORAGE_KEY))).toEqual({
      navigation: 240,
      inspector: 280,
    });
  });

  it("restores valid saved layout values", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ navigation: 300, inspector: 350 }),
    );

    render(<App />);

    expect(screen.getByTestId("separator-nav-content")).toHaveAttribute(
      "aria-valuenow",
      "300",
    );

    expect(screen.getByTestId("separator-editor-inspector")).toHaveAttribute(
      "aria-valuenow",
    );
  });

  it("falls back to defaults for malformed stored JSON", () => {
    localStorage.setItem(STORAGE_KEY, "{invalid-json");

    render(<App />);

    expect(screen.getByTestId("separator-nav-content")).toHaveAttribute(
      "aria-valuenow",
      "240",
    );

    expect(JSON.parse(localStorage.getItem(STORAGE_KEY))).toEqual({
      navigation: 240,
      inspector: 280,
    });
  });

  it("falls back to defaults for out-of-range saved values", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ navigation: 900, inspector: 100 }),
    );

    render(<App />);

    expect(screen.getByTestId("separator-nav-content")).toHaveAttribute(
      "aria-valuenow",
      "240",
    );

    expect(JSON.parse(localStorage.getItem(STORAGE_KEY))).toEqual({
      navigation: 240,
      inspector: 280,
    });
  });

  it("resizes the navigation panel through pointer dragging", () => {
    render(<App />);

    const split = screen.getByTestId("split-nav-content");
    const separator = screen.getByTestId("separator-nav-content");

    mockWidth(split, 1000);

    fireEvent.pointerDown(separator, {
      button: 0,
      clientX: 240,
    });

    fireEvent.pointerMove(window, {
      clientX: 300,
    });

    fireEvent.pointerUp(window);

    expect(separator).toHaveAttribute("aria-valuenow", "300");

    expect(JSON.parse(localStorage.getItem(STORAGE_KEY))).toEqual({
      navigation: 300,
      inspector: 280,
    });
  });

  it("resizes the inspector panel independently", () => {
    render(<App />);

    const split = screen.getByTestId("split-editor-inspector");
    const separator = screen.getByTestId("separator-editor-inspector");

    mockWidth(split, 900);

    fireEvent.pointerDown(separator, {
      button: 0,
      clientX: 700,
    });

    fireEvent.pointerMove(window, {
      clientX: 650,
    });

    fireEvent.pointerUp(window);

    expect(JSON.parse(localStorage.getItem(STORAGE_KEY))).toEqual({
      navigation: 240,
      inspector: 330,
    });
  });

  it("supports keyboard resizing with arrow keys", () => {
    render(<App />);

    const separator = screen.getByTestId("separator-nav-content");

    fireEvent.keyDown(separator, { key: "ArrowRight" });

    expect(separator).toHaveAttribute("aria-valuenow", "250");

    fireEvent.keyDown(separator, { key: "ArrowLeft" });

    expect(separator).toHaveAttribute("aria-valuenow", "240");
  });

  it("supports Home and End keyboard boundaries", () => {
    render(<App />);

    const separator = screen.getByTestId("separator-nav-content");

    fireEvent.keyDown(separator, { key: "Home" });

    expect(separator).toHaveAttribute("aria-valuenow", "160");

    fireEvent.keyDown(separator, { key: "End" });

    expect(separator).toHaveAttribute("aria-valuenow", "360");
  });

  it("persists layout changes across application remounts", async () => {
    const firstRender = render(<App />);

    const split = screen.getByTestId("split-nav-content");
    const separator = screen.getByTestId("separator-nav-content");

    mockWidth(split, 1000);

    fireEvent.pointerDown(separator, {
      button: 0,
      clientX: 240,
    });

    fireEvent.pointerMove(window, {
      clientX: 310,
    });

    fireEvent.pointerUp(window);

    await waitFor(() => {
      expect(JSON.parse(localStorage.getItem(STORAGE_KEY))).toEqual({
        navigation: 310,
        inspector: 280,
      });
    });

    firstRender.unmount();

    render(<App />);

    expect(screen.getByTestId("separator-nav-content")).toHaveAttribute(
      "aria-valuenow",
      "310",
    );
  });

  it("resets both panels and persisted values to defaults", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ navigation: 320, inspector: 380 }),
    );

    render(<App />);

    fireEvent.click(screen.getByTestId("reset-layout"));

    expect(screen.getByTestId("separator-nav-content")).toHaveAttribute(
      "aria-valuenow",
      "240",
    );

    expect(JSON.parse(localStorage.getItem(STORAGE_KEY))).toEqual({
      navigation: 240,
      inspector: 280,
    });

    expect(screen.getByTestId("layout-status")).toHaveTextContent(
      "Layout reset",
    );
  });

  it("does not resize a panel beyond its configured limits", () => {
    render(<App />);

    const split = screen.getByTestId("split-nav-content");
    const separator = screen.getByTestId("separator-nav-content");

    mockWidth(split, 1000);

    fireEvent.pointerDown(separator, {
      button: 0,
      clientX: 240,
    });

    fireEvent.pointerMove(window, {
      clientX: 1200,
    });

    fireEvent.pointerUp(window);

    expect(separator).toHaveAttribute("aria-valuenow", "360");
  });

  it("cleans up pointer tracking when the workspace unmounts", () => {
    const { unmount } = render(<App />);

    const separator = screen.getByTestId("separator-nav-content");

    fireEvent.pointerDown(separator, {
      button: 0,
      clientX: 240,
    });

    expect(document.body.style.userSelect).toBe("none");

    unmount();

    expect(document.body.style.userSelect).not.toBe("none");
  });
});
