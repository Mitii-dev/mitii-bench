import { describe, expect, it, vi, afterEach } from "vitest";
import { render, screen, waitFor, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("Design Theme Studio", () => {
  it("renders the complete theme studio", () => {
    render(<App />);

    expect(screen.getByTestId("design-theme-studio")).toBeInTheDocument();
    expect(screen.getByTestId("token-editor")).toBeInTheDocument();
    expect(screen.getByTestId("palette-generator")).toBeInTheDocument();
    expect(screen.getByTestId("contrast-results")).toBeInTheDocument();
    expect(screen.getByTestId("component-preview")).toBeInTheDocument();
  });

  it("provides all required design tokens", () => {
    render(<App />);

    [
      "primary",
      "secondary",
      "accent",
      "background",
      "surface",
      "text",
      "muted",
      "border",
      "success",
      "warning",
      "danger",
    ].forEach((token) => {
      expect(screen.getByTestId(`token-${token}`)).toBeInTheDocument();
    });
  });

  it("updates a design token when a valid hex value is entered", async () => {
    const user = userEvent.setup();
    render(<App />);

    const primary = screen.getByTestId("token-primary");

    await user.clear(primary);
    await user.type(primary, "#FF5500");

    expect(primary).toHaveValue("#FF5500");
  });

  it("does not apply an invalid hexadecimal color", async () => {
    const user = userEvent.setup();
    render(<App />);

    const primary = screen.getByTestId("token-primary");

    await user.clear(primary);
    await user.type(primary, "invalid");

    expect(primary).toHaveValue("invalid");

    await user.tab();

    expect(primary).toHaveValue("#635BFF");
  });

  it("generates five selectable palette colors", () => {
    render(<App />);

    for (let index = 0; index < 5; index++) {
      expect(screen.getByTestId(`palette-color-${index}`)).toBeInTheDocument();
    }
  });

  it("applies a generated palette color to the selected token", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("palette-color-2"));

    const primary = screen.getByTestId("token-primary");

    expect(primary.value).toMatch(/^#[0-9A-F]{6}$/);
  });

  it("switches between light and dark themes", async () => {
    const user = userEvent.setup();
    render(<App />);

    const mode = screen.getByTestId("theme-mode");

    expect(mode).toHaveValue("light");

    await user.selectOptions(mode, "dark");

    expect(mode).toHaveValue("dark");
    expect(screen.getByTestId("token-primary")).toHaveValue("#8B83FF");
  });

  it("preserves independently edited tokens between modes", async () => {
    const user = userEvent.setup();
    render(<App />);

    const primary = screen.getByTestId("token-primary");

    await user.clear(primary);
    await user.type(primary, "#FF0000");

    await user.selectOptions(screen.getByTestId("theme-mode"), "dark");

    expect(screen.getByTestId("token-primary")).toHaveValue("#8B83FF");

    await user.selectOptions(screen.getByTestId("theme-mode"), "light");

    expect(screen.getByTestId("token-primary")).toHaveValue("#FF0000");
  });

  it("recalculates contrast when text colors change", async () => {
    const user = userEvent.setup();
    render(<App />);

    const initialRatio = screen.getByTestId("contrast-ratio").textContent;

    const textColor = screen.getByTestId("token-text");

    await user.clear(textColor);
    await user.type(textColor, "#000000");

    expect(screen.getByTestId("contrast-ratio").textContent).not.toBe(
      initialRatio,
    );
  });

  it("displays WCAG contrast pass and fail results", async () => {
    const user = userEvent.setup();
    render(<App />);

    const results = screen.getByTestId("contrast-results");

    expect(results).toHaveTextContent("AA normal text");
    expect(results).toHaveTextContent("AA large text");
    expect(results).toHaveTextContent("AAA normal text");
    expect(results).toHaveTextContent("Pass");

    const textColor = screen.getByTestId("token-text");
    await user.clear(textColor);
    await user.type(textColor, "#F8FAFC");

    expect(results).toHaveTextContent("Fail");
  });

  it("resets the active theme to its default values", async () => {
    const user = userEvent.setup();
    render(<App />);

    const primary = screen.getByTestId("token-primary");

    await user.clear(primary);
    await user.type(primary, "#FF0000");

    await user.click(screen.getByTestId("theme-reset"));

    expect(primary).toHaveValue("#635BFF");
  });

  it("resets only the currently active theme", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(screen.getByTestId("theme-mode"), "dark");

    const primary = screen.getByTestId("token-primary");

    await user.clear(primary);
    await user.type(primary, "#FF0000");

    await user.click(screen.getByTestId("theme-reset"));

    expect(primary).toHaveValue("#8B83FF");

    await user.selectOptions(screen.getByTestId("theme-mode"), "light");

    expect(screen.getByTestId("token-primary")).toHaveValue("#635BFF");
  });

  it("exports a JSON theme file", async () => {
    const user = userEvent.setup();

    const createObjectURL = vi.fn(() => "blob:test");
    const revokeObjectURL = vi.fn();

    vi.stubGlobal("URL", {
      ...URL,
      createObjectURL,
      revokeObjectURL,
    });

    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});

    render(<App />);

    await user.click(screen.getByTestId("theme-export"));

    expect(createObjectURL).toHaveBeenCalled();
    expect(clickSpy).toHaveBeenCalled();
    expect(revokeObjectURL).toHaveBeenCalled();
  });

  it("imports a valid JSON theme", async () => {
    const user = userEvent.setup();
    render(<App />);

    const importedTheme = {
      name: "Imported Theme",
      mode: "dark",
      tokens: {
        primary: "#112233",
        secondary: "#223344",
        accent: "#334455",
        background: "#445566",
        surface: "#556677",
        text: "#667788",
        muted: "#778899",
        border: "#8899AA",
        success: "#99AABB",
        warning: "#AABBCC",
        danger: "#BBCCDD",
      },
    };

    const file = new File([JSON.stringify(importedTheme)], "theme.json", {
      type: "application/json",
    });

    Object.defineProperty(file, "text", {
      value: async () => JSON.stringify(importedTheme),
    });

    await user.upload(screen.getByTestId("theme-import"), file);

    await waitFor(() => {
      expect(screen.getByTestId("theme-mode")).toHaveValue("dark");
      expect(screen.getByTestId("theme-name")).toHaveValue("Imported Theme");
      expect(screen.getByTestId("token-primary")).toHaveValue("#112233");
    });

    expect(screen.queryByTestId("import-error")).not.toBeInTheDocument();
  });

  it("rejects malformed JSON without changing the active theme", async () => {
    const user = userEvent.setup();
    render(<App />);

    const file = new File(["{ invalid json"], "broken.json", {
      type: "application/json",
    });

    Object.defineProperty(file, "text", {
      value: async () => "{ invalid json",
    });

    await user.upload(screen.getByTestId("theme-import"), file);

    await waitFor(() => {
      expect(screen.getByTestId("import-error")).toBeInTheDocument();
    });

    expect(screen.getByTestId("token-primary")).toHaveValue("#635BFF");
  });

  it("rejects incomplete or invalid theme tokens", async () => {
    const user = userEvent.setup();
    render(<App />);

    const invalidTheme = {
      name: "Invalid Theme",
      mode: "light",
      tokens: {
        primary: "#123456",
      },
    };

    const file = new File([JSON.stringify(invalidTheme)], "invalid.json", {
      type: "application/json",
    });

    Object.defineProperty(file, "text", {
      value: async () => JSON.stringify(invalidTheme),
    });

    await user.upload(screen.getByTestId("theme-import"), file);

    await waitFor(() => {
      expect(screen.getByTestId("import-error")).toBeInTheDocument();
    });

    expect(screen.getByTestId("token-primary")).toHaveValue("#635BFF");
  });

  it("updates the theme name", async () => {
    const user = userEvent.setup();
    render(<App />);

    const name = screen.getByTestId("theme-name");

    await user.clear(name);
    await user.type(name, "Corporate Design System");

    expect(name).toHaveValue("Corporate Design System");
  });
});
