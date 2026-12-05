import React, { useMemo, useRef, useState } from "react";

const DEFAULT_THEMES = {
  light: {
    primary: "#635BFF",
    secondary: "#64748B",
    accent: "#EC4899",
    background: "#F8FAFC",
    surface: "#FFFFFF",
    text: "#172033",
    muted: "#64748B",
    border: "#E2E8F0",
    success: "#16A34A",
    warning: "#D97706",
    danger: "#DC2626",
  },
  dark: {
    primary: "#8B83FF",
    secondary: "#94A3B8",
    accent: "#F472B6",
    background: "#0F172A",
    surface: "#1E293B",
    text: "#F8FAFC",
    muted: "#94A3B8",
    border: "#334155",
    success: "#4ADE80",
    warning: "#FBBF24",
    danger: "#F87171",
  },
};

const TOKEN_LABELS = {
  primary: "Primary",
  secondary: "Secondary",
  accent: "Accent",
  background: "Background",
  surface: "Surface",
  text: "Text",
  muted: "Muted text",
  border: "Border",
  success: "Success",
  warning: "Warning",
  danger: "Danger",
};

const clone = (value) => JSON.parse(JSON.stringify(value));

function isHex(value) {
  return /^#[0-9a-fA-F]{6}$/.test(value);
}

function rgb(hex) {
  const value = hex.replace("#", "");
  return [
    parseInt(value.slice(0, 2), 16),
    parseInt(value.slice(2, 4), 16),
    parseInt(value.slice(4, 6), 16),
  ];
}

function luminance(hex) {
  const channels = rgb(hex).map((channel) => {
    const normalized = channel / 255;
    return normalized <= 0.04045
      ? normalized / 12.92
      : ((normalized + 0.055) / 1.055) ** 2.4;
  });

  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(foreground, background) {
  const a = luminance(foreground);
  const b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function mixColors(hex, target, amount) {
  const first = rgb(hex);
  const second = rgb(target);

  return (
    "#" +
    first
      .map((channel, index) =>
        Math.round(channel + (second[index] - channel) * amount)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
      .toUpperCase()
  );
}

function generatePalette(color) {
  return [
    mixColors(color, "#FFFFFF", 0.65),
    mixColors(color, "#FFFFFF", 0.35),
    color.toUpperCase(),
    mixColors(color, "#000000", 0.25),
    mixColors(color, "#000000", 0.5),
  ];
}

function App() {
  const [mode, setMode] = useState("light");
  const [themes, setThemes] = useState(() => clone(DEFAULT_THEMES));
  const [themeName, setThemeName] = useState("My Design System");
  const [baseColor, setBaseColor] = useState("#635BFF");
  const [selectedToken, setSelectedToken] = useState("primary");
  const [drafts, setDrafts] = useState({});
  const [importError, setImportError] = useState("");
  const fileInput = useRef(null);

  const tokens = themes[mode];

  const palette = useMemo(() => generatePalette(baseColor), [baseColor]);

  const ratio = contrastRatio(tokens.text, tokens.background);
  const largeRatio = contrastRatio(tokens.text, tokens.surface);

  const updateToken = (name, value) => {
    setThemes((previous) => ({
      ...previous,
      [mode]: {
        ...previous[mode],
        [name]: value.toUpperCase(),
      },
    }));
    setDrafts((previous) => ({ ...previous, [name]: value }));
  };

  const updateDraft = (name, value) => {
    setDrafts((previous) => ({ ...previous, [name]: value }));

    if (isHex(value)) {
      updateToken(name, value);
    }
  };

  const resetTheme = () => {
    setThemes((previous) => ({
      ...previous,
      [mode]: clone(DEFAULT_THEMES[mode]),
    }));
    setDrafts({});
  };

  const applyPaletteColor = (color) => {
    updateToken(selectedToken, color);
  };

  const exportTheme = () => {
    const payload = {
      name: themeName,
      mode,
      tokens: clone(tokens),
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `${themeName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const importTheme = async (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setImportError("");

    try {
      if (!file.name.toLowerCase().endsWith(".json")) {
        throw new Error("Please select a JSON theme file.");
      }

      const content = await file.text();
      const parsed = JSON.parse(content);

      if (
        !parsed ||
        typeof parsed !== "object" ||
        Array.isArray(parsed) ||
        typeof parsed.name !== "string" ||
        !parsed.name.trim() ||
        !["light", "dark"].includes(parsed.mode) ||
        !parsed.tokens ||
        typeof parsed.tokens !== "object" ||
        Array.isArray(parsed.tokens)
      ) {
        throw new Error("Invalid theme structure.");
      }

      const requiredTokens = Object.keys(DEFAULT_THEMES.light);

      if (
        !requiredTokens.every(
          (key) =>
            typeof parsed.tokens[key] === "string" && isHex(parsed.tokens[key]),
        ) ||
        Object.keys(parsed.tokens).some((key) => !requiredTokens.includes(key))
      ) {
        throw new Error("Theme contains missing or invalid color tokens.");
      }

      const importedTokens = Object.fromEntries(
        requiredTokens.map((key) => [key, parsed.tokens[key].toUpperCase()]),
      );

      setThemes((previous) => ({
        ...previous,
        [parsed.mode]: importedTokens,
      }));

      setMode(parsed.mode);
      setThemeName(parsed.name.trim());
      setDrafts({});
    } catch (error) {
      setImportError(error.message || "Unable to import theme.");
    } finally {
      event.target.value = "";
    }
  };

  const pageStyle = {
    minHeight: "100vh",
    background: tokens.background,
    color: tokens.text,
    fontFamily: "Inter, system-ui, sans-serif",
    padding: "24px",
    transition: "background 0.2s, color 0.2s",
  };

  const panelStyle = {
    background: tokens.surface,
    border: `1px solid ${tokens.border}`,
    borderRadius: "14px",
    padding: "20px",
    minWidth: 0,
  };

  const labelStyle = {
    display: "block",
    fontSize: "13px",
    fontWeight: 600,
    marginBottom: "7px",
  };

  const inputStyle = {
    width: "100%",
    boxSizing: "border-box",
    padding: "10px",
    borderRadius: "8px",
    border: `1px solid ${tokens.border}`,
    background: tokens.background,
    color: tokens.text,
    fontSize: "14px",
  };

  const buttonStyle = {
    border: "none",
    borderRadius: "8px",
    padding: "10px 15px",
    fontWeight: 650,
    cursor: "pointer",
    fontSize: "13px",
  };

  const button = (background, color = "#FFFFFF") => ({
    ...buttonStyle,
    background,
    color,
  });

  const contrastStatus = (value, threshold) =>
    value >= threshold ? "Pass" : "Fail";

  return (
    <main style={pageStyle} data-testid="design-theme-studio">
      <style>{`
        * { box-sizing: border-box; }
        button:focus-visible, input:focus-visible, select:focus-visible {
          outline: 3px solid ${tokens.primary};
          outline-offset: 3px;
        }
        button:hover { filter: brightness(0.94); }
        .studio-grid {
          display: grid;
          grid-template-columns: minmax(270px, 0.85fr) minmax(0, 1.5fr);
          gap: 18px;
        }
        .studio-bottom {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 18px;
          margin-top: 18px;
        }
        .token-row {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 48px minmax(90px, 1fr);
          gap: 10px;
          align-items: center;
          margin-bottom: 12px;
        }
        @media(max-width: 760px) {
          .studio-grid, .studio-bottom {
            grid-template-columns: 1fr;
          }
          .token-row {
            grid-template-columns: minmax(0, 1fr) 40px minmax(85px, 1fr);
          }
        }
      `}</style>

      <header
        style={{
          maxWidth: "1250px",
          margin: "0 auto 24px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "16px",
        }}
      >
        <div>
          <div
            style={{
              color: tokens.primary,
              fontSize: "12px",
              fontWeight: 800,
              letterSpacing: "2px",
              marginBottom: "8px",
            }}
          >
            DESIGN SYSTEM WORKSPACE
          </div>

          <h1 style={{ fontSize: "28px", margin: "0 0 8px" }}>Theme Studio</h1>

          <p style={{ color: tokens.muted, margin: 0, fontSize: "13px" }}>
            Create, manage and validate your design language.
          </p>
        </div>

        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button
            style={button(tokens.surface, tokens.text)}
            onClick={resetTheme}
            data-testid="theme-reset"
          >
            Reset theme
          </button>

          <button
            style={button(tokens.primary)}
            onClick={exportTheme}
            data-testid="theme-export"
          >
            Export JSON ↓
          </button>

          <button
            style={button(tokens.surface, tokens.text)}
            onClick={() => fileInput.current?.click()}
          >
            Import JSON ↑
          </button>

          <input
            ref={fileInput}
            type="file"
            accept=".json,application/json"
            aria-label="Import theme JSON"
            data-testid="theme-import"
            onChange={importTheme}
            style={{ display: "none" }}
          />
        </div>
      </header>

      <div style={{ maxWidth: "1250px", margin: "auto" }}>
        <section style={{ ...panelStyle, marginBottom: "18px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "16px",
              justifyContent: "space-between",
              flexWrap: "wrap",
            }}
          >
            <div style={{ flex: "1 1 220px" }}>
              <label style={labelStyle} htmlFor="theme-name-input">
                Theme name
              </label>
              <input
                id="theme-name-input"
                data-testid="theme-name"
                value={themeName}
                onChange={(event) => setThemeName(event.target.value)}
                style={{ ...inputStyle, maxWidth: "350px" }}
              />
            </div>

            <div>
              <label style={labelStyle} htmlFor="theme-mode-select">
                Appearance
              </label>
              <select
                id="theme-mode-select"
                data-testid="theme-mode"
                value={mode}
                onChange={(event) => {
                  setMode(event.target.value);
                  setDrafts({});
                }}
                style={{ ...inputStyle, minWidth: "150px" }}
              >
                <option value="light">Light mode</option>
                <option value="dark">Dark mode</option>
              </select>
            </div>
          </div>

          {importError && (
            <p
              role="alert"
              data-testid="import-error"
              style={{ color: tokens.danger, fontSize: "13px" }}
            >
              {importError}
            </p>
          )}
        </section>

        <div className="studio-grid">
          <section style={panelStyle} data-testid="token-editor">
            <h2 style={{ fontSize: "17px", marginTop: 0 }}>Design tokens</h2>

            <p
              style={{
                color: tokens.muted,
                fontSize: "12px",
                marginBottom: "20px",
              }}
            >
              Customize the colors used throughout your design system.
            </p>

            {Object.entries(TOKEN_LABELS).map(([key, label]) => (
              <div className="token-row" key={key}>
                <label
                  htmlFor={`token-${key}`}
                  style={{ fontSize: "13px", fontWeight: 550 }}
                >
                  {label}
                </label>

                <input
                  aria-label={`${label} color picker`}
                  type="color"
                  value={tokens[key]}
                  onChange={(event) => {
                    updateToken(key, event.target.value);
                  }}
                  style={{
                    width: "40px",
                    height: "34px",
                    padding: "2px",
                    border: `1px solid ${tokens.border}`,
                    borderRadius: "6px",
                    cursor: "pointer",
                  }}
                />

                <input
                  id={`token-${key}`}
                  data-testid={`token-${key}`}
                  aria-label={`${label} hex value`}
                  value={drafts[key] ?? tokens[key]}
                  onChange={(event) => updateDraft(key, event.target.value)}
                  onBlur={() => {
                    setDrafts((previous) => ({
                      ...previous,
                      [key]: tokens[key],
                    }));
                  }}
                  style={{
                    ...inputStyle,
                    fontFamily: "monospace",
                    fontSize: "12px",
                  }}
                />
              </div>
            ))}
          </section>

          <div
            style={{ display: "flex", flexDirection: "column", gap: "18px" }}
          >
            <section style={panelStyle} data-testid="palette-generator">
              <h2 style={{ fontSize: "17px", marginTop: 0 }}>
                Color palette generator
              </h2>

              <p style={{ fontSize: "12px", color: tokens.muted }}>
                Generate lighter and darker shades from a base color.
              </p>

              <label style={labelStyle} htmlFor="base-color">
                Base color
              </label>

              <div
                style={{
                  display: "flex",
                  gap: "10px",
                  alignItems: "center",
                  flexWrap: "wrap",
                }}
              >
                <input
                  id="base-color"
                  aria-label="Palette base color"
                  type="color"
                  value={baseColor}
                  onChange={(event) => setBaseColor(event.target.value)}
                />

                <input
                  aria-label="Palette base hex"
                  value={baseColor}
                  onChange={(event) => {
                    if (isHex(event.target.value)) {
                      setBaseColor(event.target.value);
                    }
                  }}
                  style={{ ...inputStyle, maxWidth: "150px" }}
                />

                <select
                  aria-label="Target design token"
                  value={selectedToken}
                  onChange={(event) => setSelectedToken(event.target.value)}
                  style={{ ...inputStyle, flex: 1 }}
                >
                  {Object.keys(TOKEN_LABELS).map((key) => (
                    <option key={key} value={key}>
                      Apply to {TOKEN_LABELS[key]}
                    </option>
                  ))}
                </select>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(5, minmax(0, 1fr))",
                  gap: "8px",
                  marginTop: "18px",
                }}
              >
                {palette.map((color, index) => (
                  <button
                    key={`${color}-${index}`}
                    data-testid={`palette-color-${index}`}
                    aria-label={`Apply palette color ${color}`}
                    title={`Apply ${color}`}
                    onClick={() => applyPaletteColor(color)}
                    style={{
                      background: color,
                      color: luminance(color) > 0.45 ? "#111827" : "#FFFFFF",
                      border: "2px solid transparent",
                      borderRadius: "8px",
                      minHeight: "70px",
                      cursor: "pointer",
                      fontSize: "10px",
                      fontWeight: 700,
                      overflowWrap: "anywhere",
                    }}
                  >
                    {color}
                  </button>
                ))}
              </div>
            </section>

            <section style={panelStyle} data-testid="contrast-results">
              <h2 style={{ fontSize: "17px", marginTop: 0 }}>
                Accessibility & contrast
              </h2>

              <p style={{ fontSize: "12px", color: tokens.muted }}>
                WCAG contrast analysis for active text and background colors.
              </p>

              <div
                style={{
                  padding: "18px",
                  borderRadius: "10px",
                  background: tokens.background,
                  border: `1px solid ${tokens.border}`,
                  marginBottom: "16px",
                }}
              >
                <div
                  data-testid="contrast-ratio"
                  style={{ fontSize: "30px", fontWeight: 800 }}
                >
                  {ratio.toFixed(2)}:1
                </div>
                <div style={{ fontSize: "12px", color: tokens.muted }}>
                  Text / Background contrast ratio
                </div>
              </div>

              {[
                ["AA normal text", 4.5, ratio],
                ["AA large text", 3, ratio],
                ["AAA normal text", 7, ratio],
              ].map(([label, threshold, value]) => {
                const passed = value >= threshold;

                return (
                  <div
                    key={label}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: "10px",
                      alignItems: "center",
                      padding: "10px 0",
                      borderBottom: `1px solid ${tokens.border}`,
                      fontSize: "13px",
                    }}
                  >
                    <span>
                      {label} ({threshold}:1)
                    </span>
                    <strong
                      style={{
                        color: passed ? tokens.success : tokens.danger,
                      }}
                    >
                      {contrastStatus(value, threshold)}
                    </strong>
                  </div>
                );
              })}

              <p style={{ color: tokens.muted, fontSize: "11px" }}>
                Large text requires a 3:1 minimum contrast ratio. Other
                thresholds follow WCAG contrast requirements.
              </p>

              <div
                aria-label="Surface contrast ratio"
                style={{ fontSize: "12px", color: tokens.muted }}
              >
                Text / Surface: {largeRatio.toFixed(2)}:1
              </div>
            </section>
          </div>
        </div>

        <section
          style={{ ...panelStyle, marginTop: "18px" }}
          data-testid="component-preview"
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "12px",
              marginBottom: "20px",
            }}
          >
            <div>
              <h2 style={{ fontSize: "18px", margin: "0 0 6px" }}>
                Live component preview
              </h2>
              <p style={{ fontSize: "12px", color: tokens.muted, margin: 0 }}>
                Components update automatically when tokens change.
              </p>
            </div>

            <span
              style={{
                background: tokens.primary,
                color: "#FFFFFF",
                padding: "7px 12px",
                borderRadius: "20px",
                fontSize: "11px",
                fontWeight: 700,
              }}
            >
              {mode.toUpperCase()} THEME
            </span>
          </div>

          <div
            style={{
              padding: "20px",
              background: tokens.background,
              border: `1px solid ${tokens.border}`,
              borderRadius: "12px",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: "12px",
                paddingBottom: "18px",
                borderBottom: `1px solid ${tokens.border}`,
              }}
            >
              <strong style={{ fontSize: "16px" }}>Studio Components</strong>
              <div style={{ display: "flex", gap: "8px" }}>
                <button style={button(tokens.primary)}>Primary</button>
                <button
                  style={{
                    ...buttonStyle,
                    background: tokens.surface,
                    color: tokens.text,
                    border: `1px solid ${tokens.border}`,
                  }}
                >
                  Secondary
                </button>
              </div>
            </div>

            <h3 style={{ marginBottom: "6px" }}>Build consistent interfaces</h3>

            <p style={{ color: tokens.muted, fontSize: "13px" }}>
              Your design tokens power every component in this preview.
            </p>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
                gap: "12px",
                marginTop: "18px",
              }}
            >
              {[
                ["Success", tokens.success],
                ["Warning", tokens.warning],
                ["Danger", tokens.danger],
              ].map(([label, color]) => (
                <div
                  key={label}
                  style={{
                    padding: "13px",
                    background: tokens.surface,
                    border: `1px solid ${tokens.border}`,
                    borderRadius: "9px",
                  }}
                >
                  <div
                    style={{
                      width: "10px",
                      height: "10px",
                      display: "inline-block",
                      background: color,
                      borderRadius: "50%",
                      marginRight: "8px",
                    }}
                  />
                  <strong style={{ fontSize: "13px" }}>{label}</strong>
                </div>
              ))}
            </div>

            <div style={{ marginTop: "18px" }}>
              <label style={labelStyle} htmlFor="preview-input">
                Example text field
              </label>
              <input
                id="preview-input"
                placeholder="Enter something..."
                style={inputStyle}
              />
            </div>

            <div
              style={{
                marginTop: "18px",
                padding: "16px",
                background: tokens.surface,
                border: `1px solid ${tokens.border}`,
                borderRadius: "10px",
              }}
            >
              <strong>Preview card</strong>
              <p style={{ color: tokens.muted, fontSize: "12px" }}>
                This card uses your active surface, text and border tokens.
              </p>
              <button style={button(tokens.accent)}>Explore components</button>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

export { App };
export default App;
