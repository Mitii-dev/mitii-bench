# Accessibility Audit

Build an accessibility inspection dashboard in `src/App.jsx` using the existing React starter. The tool must inspect a deterministic sample page and present measurable results, findings, and actionable remediation guidance.

## Audit overview

- Display the total number of findings, grouped by severity.
- Show an overall audit status that updates when findings are resolved.
- Provide an issue list with severity, WCAG reference, affected element, and remediation guidance.
- Use `data-testid="accessibility-audit"` for the application root and `data-testid="audit-summary"` for the summary.

## Color contrast inspection

- Provide foreground and background color inputs.
- Use `data-testid="contrast-inspector"`, `data-testid="foreground-color"`, and `data-testid="background-color"`.
- Calculate the WCAG contrast ratio using relative luminance.
- Display the ratio and pass/fail status for normal text (4.5:1) and large text (3:1).
- Update results when either color changes.
- Use `data-testid="contrast-ratio"` and `data-testid="contrast-status"`.

## Heading hierarchy

- Display the sample page's heading structure in document order.
- Use `data-testid="heading-hierarchy"` and `data-testid="heading-item"`.
- Identify skipped heading levels, such as H2 followed by H4.
- Display a clear issue message and remediation guidance.
- Do not report a skipped level when heading levels progress normally.

## Keyboard focus inspection

- Display the sample page's focus sequence in traversal order.
- Use `data-testid="focus-order"` and `data-testid="focus-item"`.
- Identify elements that cannot be reached using the keyboard.
- Identify duplicate or invalid focus-order positions.
- Provide a visible status for each element and actionable guidance for failures.

## Reduced-motion preferences

- Provide a reduced-motion preference control using `data-testid="reduced-motion-toggle"`.
- Show whether reduced motion is enabled or disabled.
- Provide a preview using `data-testid="motion-preview"`.
- When reduced motion is enabled, the preview must not use animated transitions.
- Display guidance when motion is enabled and the preference is not respected.

## Zoom resilience

- Provide selectable zoom levels of 100%, 200%, and 400%.
- Use `data-testid="zoom-resilience"` and `data-testid="zoom-level"`.
- Display the effective viewport width and whether horizontal overflow is detected.
- Show a pass/fail result and remediation guidance.
- The sample page must have deterministic layout characteristics so the results are reproducible.

## Actionable issue reporting

- Use `data-testid="issue-report"` for the issue report section and `data-testid="issue-item"` for each finding.
- Each finding must include a title, severity, WCAG criterion, affected element, and recommendation.
- Allow an individual finding to be marked resolved using `data-testid="resolve-issue-button"`.
- Resolved findings must no longer count as active findings.
- Display active and resolved issue counts.
- Include a report-generation action using `data-testid="generate-report-button"`.
- Display a generated report summary using `data-testid="generated-report"`.
- The report must reflect the current active and resolved findings.

## Accessibility and implementation requirements

- Use semantic HTML and accessible labels for all inputs and controls.
- Ensure keyboard-operable controls and visible focus indicators.
- Announce important audit result changes using an appropriate live region.
- Keep all styling in `src/App.jsx`; do not add a separate CSS file.
- Use deterministic fixture data and no external APIs.
- Implement all functionality with React state and derived calculations.
