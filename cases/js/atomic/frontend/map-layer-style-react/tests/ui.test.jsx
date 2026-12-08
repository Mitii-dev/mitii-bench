import React from "react";
import { afterEach, describe, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

afterEach(() => {
  cleanup();
});

function getFeaturesForLayer(layerId) {
  return screen
    .queryAllByTestId("preview-feature")
    .filter((element) => element.getAttribute("data-layer") === layerId);
}

describe("Map Layer Styling Studio", () => {
  it("renders the layer editor and sample map preview", () => {
    render(<App />);

    expect(screen.getByTestId("map-layer-studio")).toBeTruthy();
    expect(screen.getByTestId("map-preview")).toBeTruthy();
    expect(screen.getAllByTestId("layer-item")).toHaveLength(3);
    expect(screen.getAllByTestId("preview-feature").length).toBeGreaterThan(0);
  });

  it("selects a layer and displays its independent settings", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: /Roads/ }));

    expect(screen.getByTestId("min-zoom").value).toBe("5");
    expect(screen.getByTestId("max-zoom").value).toBe("22");
    expect(screen.getByTestId("symbol-category").value).toBe("primary");
    expect(screen.getByTestId("labels-enabled").checked).toBe(false);
  });

  it("updates a category symbol rule in the preview", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("symbol-color"), {
      target: { value: "#ff0000" },
    });
    fireEvent.change(screen.getByTestId("symbol-size"), {
      target: { value: "18" },
    });
    fireEvent.click(screen.getByTestId("apply-symbol-rule"));

    const restaurantFeature = getFeaturesForLayer("places").find(
      (feature) => feature.getAttribute("data-category") === "restaurant",
    );

    expect(restaurantFeature).toBeTruthy();

    const symbol = within(restaurantFeature).getByTestId("feature-symbol");
    expect(symbol.style.backgroundColor).toBe("rgb(255, 0, 0)");
    expect(symbol.style.width).toBe("18px");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("keeps symbol rules independent between categories", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("symbol-color"), {
      target: { value: "#ff0000" },
    });
    fireEvent.click(screen.getByTestId("apply-symbol-rule"));

    fireEvent.change(screen.getByTestId("symbol-category"), {
      target: { value: "park" },
    });

    expect(screen.getByTestId("symbol-color").value).toBe("#27966b");
  });

  it("keeps symbol rules independent between layers", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("symbol-color"), {
      target: { value: "#ff0000" },
    });
    fireEvent.click(screen.getByTestId("apply-symbol-rule"));

    fireEvent.click(screen.getByRole("button", { name: /Roads/ }));
    fireEvent.click(screen.getByRole("button", { name: /Places/ }));

    expect(screen.getByTestId("symbol-color").value).toBe("#ff0000");
  });

  it("hides a layer when its visibility is disabled", () => {
    render(<App />);

    expect(getFeaturesForLayer("places").length).toBeGreaterThan(0);

    fireEvent.click(screen.getByTestId("layer-visibility"));

    expect(getFeaturesForLayer("places")).toHaveLength(0);
    expect(screen.getByTestId("layer-visibility").checked).toBe(false);
  });

  it("shows a layer only within its configured zoom range", () => {
    render(<App />);

    expect(getFeaturesForLayer("places").length).toBeGreaterThan(0);

    fireEvent.change(screen.getByTestId("map-zoom"), {
      target: { value: "4" },
    });

    expect(getFeaturesForLayer("places")).toHaveLength(0);
    expect(screen.getByTestId("map-preview").textContent).toMatch(
      /No features are visible/i,
    );
  });

  it("updates preview visibility when the minimum zoom changes", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("min-zoom"), {
      target: { value: "13" },
    });

    expect(getFeaturesForLayer("places")).toHaveLength(0);

    fireEvent.change(screen.getByTestId("map-zoom"), {
      target: { value: "15" },
    });

    expect(getFeaturesForLayer("places").length).toBeGreaterThan(0);
  });

  it("rejects a minimum zoom greater than the maximum zoom", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("min-zoom"), {
      target: { value: "23" },
    });

    expect(screen.getByRole("alert").textContent).toMatch(/zoom/i);
    expect(screen.getByTestId("min-zoom").value).toBe("10");
  });

  it("rejects a symbol size outside the supported range", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("symbol-size"), {
      target: { value: "50" },
    });
    fireEvent.click(screen.getByTestId("apply-symbol-rule"));

    expect(screen.getByRole("alert").textContent).toMatch(/symbol size/i);
    expect(
      within(getFeaturesForLayer("places")[0]).getByTestId("feature-symbol"),
    ).toBeTruthy();
  });

  it("hides labels only for the selected layer", () => {
    render(<App />);

    const placesFeatures = getFeaturesForLayer("places");
    expect(placesFeatures.length).toBeGreaterThan(0);

    expect(
      placesFeatures.some(
        (feature) => within(feature).queryByTestId("feature-label") !== null,
      ),
    ).toBe(true);

    fireEvent.click(screen.getByTestId("labels-enabled"));

    const updatedPlacesFeatures = getFeaturesForLayer("places");

    expect(
      updatedPlacesFeatures.every(
        (feature) => within(feature).queryByTestId("feature-label") === null,
      ),
    ).toBe(true);

    // Water labels remain enabled independently.
    expect(
      getFeaturesForLayer("water").some(
        (feature) => within(feature).queryByTestId("feature-label") !== null,
      ),
    ).toBe(true);
  });

  it("uses the selected field for feature labels", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("label-field"), {
      target: { value: "category" },
    });

    const labels = screen.getAllByTestId("feature-label");
    expect(labels.some((label) => label.textContent === "restaurant")).toBe(
      true,
    );
    expect(labels.some((label) => label.textContent === "park")).toBe(true);
  });
});
