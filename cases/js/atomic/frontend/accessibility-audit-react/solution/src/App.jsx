import React, { useMemo, useState } from "react";

const initialHeadings = [
  { id: "heading-1", level: 1, text: "Checkout" },
  { id: "heading-2", level: 2, text: "Shipping details" },
  { id: "heading-3", level: 4, text: "Delivery address" },
  { id: "heading-4", level: 2, text: "Payment method" },
];

const initialFocusItems = [
  { id: "focus-1", position: 1, name: "Email address", reachable: true },
  {
    id: "focus-2",
    position: 2,
    name: "Address autocomplete",
    reachable: false,
  },
  { id: "focus-3", position: 3, name: "Continue button", reachable: true },
  { id: "focus-4", position: 4, name: "Payment method", reachable: true },
];

const viewportWidth = 1280;
const fixtureContentWidth = 1200;

function parseHexColor(value) {
  const normalized = value.trim().replace(/^#/, "");

  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) {
    return null;
  }

  return [
    parseInt(normalized.slice(0, 2), 16),
    parseInt(normalized.slice(2, 4), 16),
    parseInt(normalized.slice(4, 6), 16),
  ];
}

function getRelativeLuminance(rgb) {
  const channels = rgb.map((channel) => {
    const normalized = channel / 255;

    return normalized <= 0.04045
      ? normalized / 12.92
      : ((normalized + 0.055) / 1.055) ** 2.4;
  });

  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function getContrastRatio(foreground, background) {
  const fg = parseHexColor(foreground);
  const bg = parseHexColor(background);

  if (!fg || !bg) return null;

  const first = getRelativeLuminance(fg);
  const second = getRelativeLuminance(bg);
  const lighter = Math.max(first, second);
  const darker = Math.min(first, second);

  return (lighter + 0.05) / (darker + 0.05);
}

function findHeadingIssues(headings) {
  const issues = [];

  headings.forEach((heading, index) => {
    if (index === 0) return;

    const previousLevel = headings[index - 1].level;

    if (heading.level > previousLevel + 1) {
      issues.push({
        id: `heading-${heading.id}`,
        title: `Heading level skipped: H${previousLevel} to H${heading.level}`,
        element: heading.text,
        recommendation: `Use H${previousLevel + 1} before H${heading.level} to preserve the document outline.`,
      });
    }
  });

  return issues;
}

function getCurrentIssues({
  contrastRatio,
  contrastValid,
  headingIssues,
  focusItems,
  reducedMotion,
  zoomOverflow,
}) {
  const issues = [];

  if (!contrastValid || (contrastRatio !== null && contrastRatio < 4.5)) {
    issues.push({
      id: "contrast",
      title: "Insufficient text color contrast",
      severity: "Serious",
      criterion: "WCAG 1.4.3",
      element: "Body text",
      recommendation:
        "Adjust the foreground or background color to achieve at least 4.5:1 for normal text.",
    });
  }

  headingIssues.forEach((issue) => {
    issues.push({
      id: issue.id,
      title: issue.title,
      severity: "Moderate",
      criterion: "WCAG 1.3.1",
      element: issue.element,
      recommendation: issue.recommendation,
    });
  });

  const unreachable = focusItems.filter((item) => !item.reachable);
  const positions = focusItems.map((item) => item.position);
  const hasDuplicatePositions = new Set(positions).size !== positions.length;

  if (unreachable.length > 0 || hasDuplicatePositions) {
    issues.push({
      id: "keyboard-focus",
      title: "Keyboard focus sequence has an unreachable element",
      severity: "Serious",
      criterion: "WCAG 2.1.1",
      element:
        unreachable.map((item) => item.name).join(", ") || "Focus sequence",
      recommendation:
        "Ensure every interactive element can receive keyboard focus and verify the tab sequence.",
    });
  }

  if (!reducedMotion) {
    issues.push({
      id: "reduced-motion",
      title: "Motion preference is not enabled",
      severity: "Moderate",
      criterion: "WCAG 2.3.3",
      element: "Animated preview",
      recommendation:
        "Respect the user's reduced-motion preference and remove non-essential motion when it is enabled.",
    });
  }

  if (zoomOverflow) {
    issues.push({
      id: "zoom",
      title: "Content overflows at the selected zoom level",
      severity: "Serious",
      criterion: "WCAG 1.4.10",
      element: "Checkout content container",
      recommendation:
        "Use responsive widths, flexible layouts, and wrapping content to avoid horizontal scrolling at high zoom.",
    });
  }

  return issues;
}

function Status({ children, tone = "neutral" }) {
  const tones = {
    pass: { background: "#dcfce7", color: "#166534" },
    fail: { background: "#fee2e2", color: "#991b1b" },
    warning: { background: "#fef3c7", color: "#92400e" },
    neutral: { background: "#e2e8f0", color: "#334155" },
  };

  return (
    <span
      style={{
        ...tones[tone],
        display: "inline-flex",
        borderRadius: 999,
        padding: "4px 9px",
        fontSize: 11,
        fontWeight: 750,
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </span>
  );
}

export function App() {
  const [foreground, setForeground] = useState("#777777");
  const [background, setBackground] = useState("#FFFFFF");
  const [headings] = useState(initialHeadings);
  const [focusItems] = useState(initialFocusItems);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [resolvedIds, setResolvedIds] = useState([]);
  const [generatedReport, setGeneratedReport] = useState("");

  const contrastRatio = useMemo(
    () => getContrastRatio(foreground, background),
    [foreground, background],
  );

  const contrastValid = contrastRatio !== null;
  const headingIssues = useMemo(() => findHeadingIssues(headings), [headings]);

  const effectiveViewportWidth = Math.round(viewportWidth / (zoom / 100));
  const zoomOverflow = fixtureContentWidth > effectiveViewportWidth;

  const currentIssues = useMemo(
    () =>
      getCurrentIssues({
        contrastRatio,
        contrastValid,
        headingIssues,
        focusItems,
        reducedMotion,
        zoomOverflow,
      }),
    [
      contrastRatio,
      contrastValid,
      headingIssues,
      focusItems,
      reducedMotion,
      zoomOverflow,
    ],
  );

  const activeIssues = currentIssues.filter(
    (issue) => !resolvedIds.includes(issue.id),
  );

  const resolvedCount = currentIssues.length - activeIssues.length;
  const seriousCount = activeIssues.filter(
    (issue) => issue.severity === "Serious",
  ).length;
  const moderateCount = activeIssues.filter(
    (issue) => issue.severity === "Moderate",
  ).length;

  const auditPassed = activeIssues.length === 0;

  const resolveIssue = (issueId) => {
    setResolvedIds((previous) =>
      previous.includes(issueId) ? previous : [...previous, issueId],
    );
  };

  const generateReport = () => {
    const lines = [
      "Accessibility Audit Report",
      `Active findings: ${activeIssues.length}`,
      `Resolved findings: ${resolvedCount}`,
      `Serious: ${seriousCount}`,
      `Moderate: ${moderateCount}`,
      `Overall status: ${auditPassed ? "Passed" : "Action required"}`,
      "",
      ...activeIssues.map(
        (issue) =>
          `[${issue.severity}] ${issue.title} — ${issue.criterion}. ${issue.recommendation}`,
      ),
    ];

    setGeneratedReport(lines.join("\n"));
  };

  const panelStyle = {
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: 14,
    padding: 20,
    minWidth: 0,
  };

  const headingStyle = {
    margin: "0 0 14px",
    fontSize: 16,
    color: "#0f172a",
    fontWeight: 750,
  };

  const labelStyle = {
    display: "block",
    fontSize: 12,
    color: "#475569",
    fontWeight: 700,
    marginBottom: 7,
  };

  const inputStyle = {
    width: "100%",
    boxSizing: "border-box",
    border: "1px solid #cbd5e1",
    borderRadius: 8,
    padding: "10px 11px",
    fontSize: 13,
    color: "#0f172a",
    background: "#ffffff",
  };

  const buttonStyle = {
    border: 0,
    borderRadius: 8,
    padding: "9px 12px",
    fontSize: 12,
    fontWeight: 750,
    cursor: "pointer",
    background: "#1d4ed8",
    color: "#ffffff",
  };

  return (
    <main
      data-testid="accessibility-audit"
      style={{
        minHeight: "100vh",
        background: "#f1f5f9",
        padding: "28px 20px 50px",
        color: "#0f172a",
        fontFamily:
          "Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      <div style={{ maxWidth: 1160, margin: "0 auto" }}>
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 18,
            flexWrap: "wrap",
            marginBottom: 22,
          }}
        >
          <div>
            <div
              style={{
                color: "#2563eb",
                fontSize: 11,
                letterSpacing: 1.4,
                fontWeight: 800,
                textTransform: "uppercase",
              }}
            >
              Quality assurance
            </div>
            <h1 style={{ margin: "7px 0 5px", fontSize: 28 }}>
              Accessibility Audit
            </h1>
            <p style={{ margin: 0, color: "#64748b", fontSize: 13 }}>
              Inspect accessibility barriers and track remediation.
            </p>
          </div>
          <div style={{ textAlign: "right" }}>
            <Status tone={auditPassed ? "pass" : "warning"}>
              {auditPassed ? "Audit passed" : "Action required"}
            </Status>
            <div style={{ color: "#64748b", fontSize: 11, marginTop: 7 }}>
              Sample: Checkout page
            </div>
          </div>
        </header>

        <section
          data-testid="audit-summary"
          aria-live="polite"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))",
            gap: 12,
            marginBottom: 18,
          }}
        >
          {[
            ["Active findings", activeIssues.length, "fail"],
            ["Serious", seriousCount, "fail"],
            ["Moderate", moderateCount, "warning"],
            ["Resolved", resolvedCount, "pass"],
          ].map(([label, value, tone]) => (
            <div
              key={label}
              style={{
                ...panelStyle,
                padding: 16,
              }}
            >
              <div style={{ color: "#64748b", fontSize: 12 }}>{label}</div>
              <div
                style={{
                  fontSize: 27,
                  fontWeight: 800,
                  marginTop: 6,
                  color:
                    tone === "pass"
                      ? "#15803d"
                      : tone === "warning"
                        ? "#b45309"
                        : "#b91c1c",
                }}
              >
                {value}
              </div>
            </div>
          ))}
        </section>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
            gap: 16,
            marginBottom: 16,
          }}
        >
          <section data-testid="contrast-inspector" style={panelStyle}>
            <h2 style={headingStyle}>Color contrast</h2>
            <p style={{ color: "#64748b", fontSize: 12, marginTop: -7 }}>
              WCAG contrast ratio calculation
            </p>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 12,
              }}
            >
              <div>
                <label htmlFor="foreground-color" style={labelStyle}>
                  Foreground color
                </label>
                <input
                  id="foreground-color"
                  data-testid="foreground-color"
                  value={foreground}
                  onChange={(event) => setForeground(event.target.value)}
                  style={inputStyle}
                />
              </div>
              <div>
                <label htmlFor="background-color" style={labelStyle}>
                  Background color
                </label>
                <input
                  id="background-color"
                  data-testid="background-color"
                  value={background}
                  onChange={(event) => setBackground(event.target.value)}
                  style={inputStyle}
                />
              </div>
            </div>

            <div
              style={{
                marginTop: 15,
                border: "1px solid #e2e8f0",
                borderRadius: 9,
                padding: 15,
                background: contrastValid ? background : "#f8fafc",
                color: contrastValid ? foreground : "#64748b",
              }}
            >
              <div style={{ fontSize: 12, marginBottom: 8 }}>
                Contrast preview
              </div>
              <strong style={{ fontSize: 20 }}>Accessible text preview</strong>
              <div style={{ fontSize: 12, marginTop: 5 }}>
                Sample body text for contrast evaluation.
              </div>
            </div>

            <div style={{ marginTop: 14 }}>
              <div style={{ color: "#64748b", fontSize: 12 }}>
                Calculated contrast ratio
              </div>
              <div
                data-testid="contrast-ratio"
                style={{ fontSize: 25, fontWeight: 800, margin: "4px 0 10px" }}
              >
                {contrastValid
                  ? `${contrastRatio.toFixed(2)}:1`
                  : "Invalid color"}
              </div>
              <div data-testid="contrast-status" aria-live="polite">
                {contrastValid ? (
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <Status tone={contrastRatio >= 4.5 ? "pass" : "fail"}>
                      AA normal: {contrastRatio >= 4.5 ? "Pass" : "Fail"}
                    </Status>
                    <Status tone={contrastRatio >= 3 ? "pass" : "fail"}>
                      AA large: {contrastRatio >= 3 ? "Pass" : "Fail"}
                    </Status>
                  </div>
                ) : (
                  <Status tone="fail">Enter valid 6-digit hex colors</Status>
                )}
              </div>
            </div>
          </section>

          <section data-testid="heading-hierarchy" style={panelStyle}>
            <h2 style={headingStyle}>Heading hierarchy</h2>
            <p style={{ color: "#64748b", fontSize: 12, marginTop: -7 }}>
              Document outline in reading order
            </p>

            <div>
              {headings.map((heading, index) => (
                <div
                  key={heading.id}
                  data-testid="heading-item"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "11px 8px",
                    borderTop: "1px solid #f1f5f9",
                    paddingLeft: `${(heading.level - 1) * 15 + 8}px`,
                  }}
                >
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 800,
                      color: "#2563eb",
                      minWidth: 22,
                    }}
                  >
                    H{heading.level}
                  </span>
                  <span style={{ fontSize: 13 }}>{heading.text}</span>
                  {index > 0 &&
                    heading.level > headings[index - 1].level + 1 && (
                      <Status tone="fail">Skipped level</Status>
                    )}
                </div>
              ))}
            </div>

            <div style={{ marginTop: 12 }}>
              {headingIssues.length === 0 ? (
                <Status tone="pass">Hierarchy valid</Status>
              ) : (
                <Status tone="fail">
                  {headingIssues.length} hierarchy issue(s)
                </Status>
              )}
            </div>
            {headingIssues.map((issue) => (
              <p
                key={issue.id}
                style={{
                  color: "#991b1b",
                  fontSize: 12,
                  lineHeight: 1.5,
                  marginBottom: 0,
                }}
              >
                {issue.recommendation}
              </p>
            ))}
          </section>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
            gap: 16,
            marginBottom: 16,
          }}
        >
          <section data-testid="focus-order" style={panelStyle}>
            <h2 style={headingStyle}>Keyboard focus order</h2>
            <p style={{ color: "#64748b", fontSize: 12, marginTop: -7 }}>
              Simulated keyboard tab sequence
            </p>

            {focusItems.map((item) => (
              <div
                key={item.id}
                data-testid="focus-item"
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 10,
                  padding: "11px 0",
                  borderTop: "1px solid #f1f5f9",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span
                    style={{
                      width: 25,
                      height: 25,
                      borderRadius: 7,
                      background: "#eff6ff",
                      color: "#1d4ed8",
                      display: "grid",
                      placeItems: "center",
                      fontSize: 11,
                      fontWeight: 800,
                    }}
                  >
                    {item.position}
                  </span>
                  <span style={{ fontSize: 13 }}>{item.name}</span>
                </div>
                <Status tone={item.reachable ? "pass" : "fail"}>
                  {item.reachable ? "Reachable" : "Not reachable"}
                </Status>
              </div>
            ))}
            <p style={{ color: "#991b1b", fontSize: 12, marginBottom: 0 }}>
              Unreachable controls must be made keyboard accessible.
            </p>
          </section>

          <section style={panelStyle}>
            <h2 style={headingStyle}>Reduced motion</h2>
            <p style={{ color: "#64748b", fontSize: 12, marginTop: -7 }}>
              Motion preference simulation
            </p>

            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                fontSize: 13,
                fontWeight: 650,
                padding: "10px 0",
              }}
            >
              <input
                type="checkbox"
                data-testid="reduced-motion-toggle"
                checked={reducedMotion}
                onChange={(event) => setReducedMotion(event.target.checked)}
              />
              Enable reduced-motion preference
            </label>

            <div
              data-testid="motion-preview"
              style={{
                border: "1px solid #e2e8f0",
                borderRadius: 10,
                padding: 17,
                background: "#f8fafc",
                marginTop: 10,
                transition: reducedMotion ? "none" : "background 500ms ease",
              }}
            >
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  background: reducedMotion ? "#64748b" : "#2563eb",
                  marginBottom: 10,
                  transition: reducedMotion ? "none" : "all 500ms ease",
                }}
              />
              <strong style={{ fontSize: 13 }}>
                {reducedMotion ? "Reduced motion active" : "Motion enabled"}
              </strong>
              <p style={{ color: "#64748b", fontSize: 12, marginBottom: 0 }}>
                {reducedMotion
                  ? "Non-essential transitions are disabled."
                  : "The preview uses a transition effect."}
              </p>
            </div>

            <div style={{ marginTop: 12 }}>
              <Status tone={reducedMotion ? "pass" : "warning"}>
                {reducedMotion
                  ? "Preference respected"
                  : "Review motion settings"}
              </Status>
            </div>
          </section>
        </div>

        <section
          data-testid="zoom-resilience"
          style={{ ...panelStyle, marginBottom: 16 }}
        >
          <h2 style={headingStyle}>Zoom resilience</h2>
          <p style={{ color: "#64748b", fontSize: 12, marginTop: -7 }}>
            Responsive layout inspection against the sample page fixture
          </p>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <label htmlFor="zoom-level" style={labelStyle}>
              Zoom level
            </label>
            <select
              id="zoom-level"
              data-testid="zoom-level"
              value={zoom}
              onChange={(event) => setZoom(Number(event.target.value))}
              style={{ ...inputStyle, width: 150 }}
            >
              <option value={100}>100%</option>
              <option value={200}>200%</option>
              <option value={400}>400%</option>
            </select>
            <Status tone={zoomOverflow ? "fail" : "pass"}>
              {zoomOverflow
                ? "Horizontal overflow detected"
                : "No horizontal overflow"}
            </Status>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: 12,
              marginTop: 17,
            }}
          >
            <div
              style={{ background: "#f8fafc", padding: 13, borderRadius: 9 }}
            >
              <div style={{ color: "#64748b", fontSize: 11 }}>
                Effective viewport width
              </div>
              <strong style={{ fontSize: 20 }}>
                {effectiveViewportWidth}px
              </strong>
            </div>
            <div
              style={{ background: "#f8fafc", padding: 13, borderRadius: 9 }}
            >
              <div style={{ color: "#64748b", fontSize: 11 }}>
                Fixture content width
              </div>
              <strong style={{ fontSize: 20 }}>{fixtureContentWidth}px</strong>
            </div>
            <div
              style={{ background: "#f8fafc", padding: 13, borderRadius: 9 }}
            >
              <div style={{ color: "#64748b", fontSize: 11 }}>
                Layout result
              </div>
              <strong style={{ fontSize: 16 }}>
                {zoomOverflow ? "Needs remediation" : "Pass"}
              </strong>
            </div>
          </div>
          {zoomOverflow && (
            <p style={{ color: "#991b1b", fontSize: 12, marginBottom: 0 }}>
              Reduce fixed-width content and allow the page to reflow at this
              effective viewport width.
            </p>
          )}
        </section>

        <section data-testid="issue-report" style={panelStyle}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <div>
              <h2 style={{ ...headingStyle, marginBottom: 5 }}>
                Actionable issue report
              </h2>
              <p style={{ color: "#64748b", fontSize: 12, margin: 0 }}>
                Resolve findings after applying the recommended remediation.
              </p>
            </div>
            <button
              type="button"
              data-testid="generate-report-button"
              onClick={generateReport}
              style={buttonStyle}
            >
              Generate report
            </button>
          </div>

          <div
            aria-live="polite"
            style={{
              display: "flex",
              gap: 8,
              flexWrap: "wrap",
              margin: "15px 0",
            }}
          >
            <Status tone="fail">{activeIssues.length} active</Status>
            <Status tone="pass">{resolvedCount} resolved</Status>
          </div>

          {currentIssues.map((issue) => {
            const resolved = resolvedIds.includes(issue.id);

            return (
              <article
                key={issue.id}
                data-testid="issue-item"
                style={{
                  border: "1px solid #e2e8f0",
                  borderRadius: 10,
                  padding: 14,
                  marginTop: 10,
                  opacity: resolved ? 0.65 : 1,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: 10,
                    flexWrap: "wrap",
                  }}
                >
                  <div>
                    <strong
                      style={{
                        fontSize: 13,
                        textDecoration: resolved ? "line-through" : "none",
                      }}
                    >
                      {issue.title}
                    </strong>
                    <div
                      style={{
                        display: "flex",
                        gap: 7,
                        flexWrap: "wrap",
                        marginTop: 8,
                      }}
                    >
                      <Status
                        tone={issue.severity === "Serious" ? "fail" : "warning"}
                      >
                        {issue.severity}
                      </Status>
                      <Status>{issue.criterion}</Status>
                      <Status>{resolved ? "Resolved" : "Open"}</Status>
                    </div>
                  </div>
                  {!resolved && (
                    <button
                      type="button"
                      data-testid="resolve-issue-button"
                      onClick={() => resolveIssue(issue.id)}
                      style={{
                        ...buttonStyle,
                        background: "#15803d",
                      }}
                    >
                      Mark resolved
                    </button>
                  )}
                </div>
                <p
                  style={{
                    fontSize: 12,
                    color: "#475569",
                    margin: "10px 0 4px",
                  }}
                >
                  <strong>Affected element:</strong> {issue.element}
                </p>
                <p
                  style={{
                    fontSize: 12,
                    color: "#475569",
                    margin: 0,
                    lineHeight: 1.5,
                  }}
                >
                  <strong>Recommendation:</strong> {issue.recommendation}
                </p>
              </article>
            );
          })}

          {currentIssues.length === 0 && (
            <p style={{ color: "#15803d", fontSize: 13 }}>
              No active findings. The current audit checks have passed.
            </p>
          )}

          {generatedReport && (
            <pre
              data-testid="generated-report"
              style={{
                whiteSpace: "pre-wrap",
                overflowWrap: "anywhere",
                background: "#0f172a",
                color: "#e2e8f0",
                borderRadius: 10,
                padding: 16,
                marginTop: 18,
                fontSize: 12,
                lineHeight: 1.6,
              }}
            >
              {generatedReport}
            </pre>
          )}
        </section>
      </div>
    </main>
  );
}
