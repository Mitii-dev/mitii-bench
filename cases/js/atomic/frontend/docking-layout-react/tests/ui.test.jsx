import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

const STORAGE_KEY = "docking-layout-workspace";

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  cleanup();
});

function readLayout() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY));
}

describe("Dockable workspace", () => {
  it("renders all four panels in their default dock zones", () => {
    render(<App />);

    expect(screen.getByTestId("panel-navigation")).toBeTruthy();
    expect(screen.getByTestId("panel-editor")).toBeTruthy();
    expect(screen.getByTestId("panel-inspector")).toBeTruthy();
    expect(screen.getByTestId("panel-console")).toBeTruthy();

    expect(
      screen
        .getByTestId("dock-zone-left")
        .contains(screen.getByTestId("panel-navigation")),
    ).toBe(true);

    expect(
      screen
        .getByTestId("dock-zone-center")
        .contains(screen.getByTestId("panel-editor")),
    ).toBe(true);

    expect(
      screen
        .getByTestId("dock-zone-right")
        .contains(screen.getByTestId("panel-inspector")),
    ).toBe(true);

    expect(
      screen
        .getByTestId("dock-zone-bottom")
        .contains(screen.getByTestId("panel-console")),
    ).toBe(true);
  });

  it("renders all dock zones, including the floating area", () => {
    render(<App />);

    for (const zone of ["left", "center", "right", "bottom", "floating"]) {
      expect(screen.getByTestId(`dock-zone-${zone}`)).toBeTruthy();
    }
  });

  it("moves a panel to another zone using its dock control", () => {
    render(<App />);

    fireEvent.click(
      screen.getByRole("button", { name: "Dock Navigation to right" }),
    );

    expect(
      screen
        .getByTestId("dock-zone-right")
        .contains(screen.getByTestId("panel-navigation")),
    ).toBe(true);

    expect(
      screen
        .getByTestId("dock-zone-left")
        .contains(screen.getByTestId("panel-navigation")),
    ).toBe(false);
  });

  it("moves a panel between zones using drag and drop", () => {
    render(<App />);

    const panel = screen.getByTestId("panel-navigation");
    const targetZone = screen.getByTestId("dock-zone-center");

    fireEvent.dragStart(panel);
    fireEvent.dragOver(targetZone);
    fireEvent.drop(targetZone);

    const movedPanel = screen.getByTestId("panel-navigation");

    expect(targetZone.contains(movedPanel)).toBe(true);
    expect(screen.getByTestId("dock-zone-left").contains(movedPanel)).toBe(
      false,
    );
  });

  it("inserts a dropped panel before the target panel", () => {
    render(<App />);

    fireEvent.click(
      screen.getByRole("button", { name: "Dock Navigation to center" }),
    );

    const navigation = screen.getByTestId("panel-navigation");
    const editor = screen.getByTestId("panel-editor");

    fireEvent.dragStart(editor);
    fireEvent.dragOver(navigation);
    fireEvent.drop(navigation);

    const centerZone = screen.getByTestId("dock-zone-center");
    const panelOrder = Array.from(
      centerZone.querySelectorAll("article[data-testid^='panel-']"),
    ).map((element) => element.getAttribute("data-testid"));

    expect(panelOrder.indexOf("panel-editor")).toBeLessThan(
      panelOrder.indexOf("panel-navigation"),
    );
  });

  it("undocks a panel into the floating area", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Undock Navigation" }));

    expect(
      screen
        .getByTestId("dock-zone-floating")
        .contains(screen.getByTestId("panel-navigation")),
    ).toBe(true);
  });

  it("docks a floating panel back into a dock zone", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Undock Navigation" }));

    fireEvent.click(
      screen.getByRole("button", { name: "Dock Navigation to bottom" }),
    );

    expect(
      screen
        .getByTestId("dock-zone-bottom")
        .contains(screen.getByTestId("panel-navigation")),
    ).toBe(true);
  });

  it("reorders panels within their current zone", () => {
    render(<App />);

    fireEvent.click(
      screen.getByRole("button", { name: "Dock Navigation to center" }),
    );

    const centerZone = screen.getByTestId("dock-zone-center");

    const getOrder = () =>
      Array.from(
        centerZone.querySelectorAll("article[data-testid^='panel-']"),
      ).map((element) => element.getAttribute("data-testid"));

    expect(getOrder()).toEqual(["panel-editor", "panel-navigation"]);

    fireEvent.click(
      screen.getByRole("button", { name: "Move Navigation earlier" }),
    );

    expect(getOrder()).toEqual(["panel-navigation", "panel-editor"]);
  });

  it("resizes a dock zone within its configured limits", () => {
    render(<App />);

    const slider = screen.getByRole("slider", {
      name: "Resize left zone",
    });

    fireEvent.change(slider, { target: { value: "320" } });

    expect(slider.value).toBe("320");
    expect(screen.getByTestId("panel-navigation")).toBeTruthy();
  });

  it("does not allow the resize input to exceed its maximum", () => {
    render(<App />);

    const slider = screen.getByRole("slider", {
      name: "Resize left zone",
    });

    expect(slider.min).toBe("180");
    expect(slider.max).toBe("480");
  });

  it("persists the updated layout to localStorage", async () => {
    render(<App />);

    fireEvent.click(
      screen.getByRole("button", { name: "Dock Navigation to right" }),
    );

    await waitFor(() => {
      expect(readLayout().panels.navigation.zone).toBe("right");
    });
  });

  it("restores a valid saved layout", () => {
    const saved = {
      version: 1,
      panels: {
        navigation: { zone: "bottom", order: 0, size: 200, x: 24, y: 24 },
        editor: { zone: "center", order: 0, size: 320, x: 100, y: 100 },
        inspector: { zone: "floating", order: 0, size: 280, x: 160, y: 120 },
        console: { zone: "right", order: 0, size: 300, x: 220, y: 180 },
      },
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));

    render(<App />);

    expect(
      screen
        .getByTestId("dock-zone-bottom")
        .contains(screen.getByTestId("panel-navigation")),
    ).toBe(true);

    expect(
      screen
        .getByTestId("dock-zone-floating")
        .contains(screen.getByTestId("panel-inspector")),
    ).toBe(true);

    expect(
      screen
        .getByTestId("dock-zone-right")
        .contains(screen.getByTestId("panel-console")),
    ).toBe(true);
  });

  it("falls back to defaults when stored JSON is malformed", () => {
    localStorage.setItem(STORAGE_KEY, "{invalid-json");

    render(<App />);

    expect(
      screen
        .getByTestId("dock-zone-left")
        .contains(screen.getByTestId("panel-navigation")),
    ).toBe(true);

    expect(
      screen
        .getByTestId("dock-zone-right")
        .contains(screen.getByTestId("panel-inspector")),
    ).toBe(true);
  });

  it("falls back to defaults when the stored layout is incomplete", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        panels: {
          navigation: {
            zone: "left",
            order: 0,
            size: 240,
            x: 24,
            y: 24,
          },
        },
      }),
    );

    render(<App />);

    expect(screen.getByTestId("panel-editor")).toBeTruthy();
    expect(screen.getByTestId("panel-inspector")).toBeTruthy();
    expect(screen.getByTestId("panel-console")).toBeTruthy();

    expect(
      screen
        .getByTestId("dock-zone-center")
        .contains(screen.getByTestId("panel-editor")),
    ).toBe(true);
  });

  it("falls back to defaults for an unsupported layout version", () => {
    const saved = {
      version: 2,
      panels: {},
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));

    render(<App />);

    expect(
      screen
        .getByTestId("dock-zone-left")
        .contains(screen.getByTestId("panel-navigation")),
    ).toBe(true);
  });

  it("resets the workspace and persisted layout to defaults", async () => {
    render(<App />);

    fireEvent.click(
      screen.getByRole("button", { name: "Dock Navigation to right" }),
    );

    fireEvent.click(screen.getByTestId("reset-layout"));

    expect(
      screen
        .getByTestId("dock-zone-left")
        .contains(screen.getByTestId("panel-navigation")),
    ).toBe(true);

    await waitFor(() => {
      expect(readLayout().panels.navigation.zone).toBe("left");
      expect(readLayout().panels.editor.zone).toBe("center");
      expect(readLayout().panels.inspector.zone).toBe("right");
      expect(readLayout().panels.console.zone).toBe("bottom");
    });
  });

  it("keeps each panel in exactly one location after docking", () => {
    render(<App />);

    fireEvent.click(
      screen.getByRole("button", { name: "Dock Navigation to bottom" }),
    );

    const panel = screen.getByTestId("panel-navigation");
    const locations = ["left", "center", "right", "bottom", "floating"].filter(
      (zone) => screen.getByTestId(`dock-zone-${zone}`).contains(panel),
    );

    expect(locations).toHaveLength(1);
  });
});
