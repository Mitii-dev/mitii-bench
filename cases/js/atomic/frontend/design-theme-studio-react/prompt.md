# Design Theme Studio

Build a complete Design Theme Studio that allows users to create, manage,
preview, validate, import, and export design themes through an interactive
React interface.

The application must work entirely in the browser without requiring a
backend or external API.

## Requirements

### 1. Design Token Management

- Provide editable design tokens for:
  - Primary color
  - Secondary color
  - Accent color
  - Background color
  - Surface color
  - Text color
  - Muted text color
  - Border color
  - Success color
  - Warning color
  - Danger color
- Display token names, current values, and color previews.
- Allow users to edit token values using color inputs and hexadecimal
  text inputs.
- Validate hexadecimal colors before applying changes.
- Prevent invalid values from corrupting the active theme.
- Provide a reset action that restores the default theme.

### 2. Color Palette Generation

- Provide a base color input.
- Generate a coordinated palette containing multiple color variations.
- Include lighter and darker variations.
- Allow a generated color to be applied to a selected design token.
- Update the preview immediately after applying a generated color.

### 3. Accessible Contrast Analysis

- Calculate WCAG contrast ratios between foreground and background colors.
- Display the contrast ratio for the active text/background combination.
- Indicate whether the combination passes:
  - WCAG AA normal text (4.5:1).
  - WCAG AA large text (3:1).
  - WCAG AAA normal text (7:1).
- Recalculate results whenever relevant tokens change.
- Display a visible pass/fail state.

### 4. Live Component Preview

Provide a preview area containing:

- Primary and secondary buttons.
- Text inputs.
- Cards.
- Headings and body text.
- Status indicators.
- A sample navigation or interface section.

All preview components must consume the active design tokens.
Changes must appear immediately without refreshing the page.

### 5. Light and Dark Modes

- Provide light and dark theme modes.
- Switching modes must update the preview and active color tokens.
- Editing tokens must update the currently selected theme.
- Switching modes must preserve each mode's independently edited values.

### 6. Theme Import and Export

- Export the active theme as a downloadable JSON file.
- The JSON must contain the theme name, mode, and design tokens.
- Provide a JSON file import control.
- Validate imported JSON before applying it.
- Reject malformed JSON, unsupported structures, and invalid colors.
- Display a useful error message when importing fails.
- Do not partially apply invalid themes.

## Interface

- Create a polished, responsive design studio interface.
- Provide clear sections for tokens, palette generation, contrast
  analysis, and component previews.
- Use accessible labels for all form controls.
- Provide visible keyboard focus states.
- Use semantic buttons, headings, and input elements.
- Ensure controls work on desktop and mobile.

## Required data-testid attributes

- design-theme-studio
- theme-name
- theme-mode
- token-editor
- token-primary
- token-secondary
- token-accent
- palette-generator
- palette-color-0
- palette-color-1
- palette-color-2
- contrast-results
- contrast-ratio
- component-preview
- theme-reset
- theme-export
- theme-import
- import-error

## Behavior

- Token changes must immediately update component previews and contrast
  calculations.
- Generated palette colors must be selectable and applicable to tokens.
- Switching between light and dark modes must preserve independent
  token configurations.
- Reset must restore the default values for the current mode.
- Export must generate valid JSON for the active theme.
- Import must validate the complete theme before updating application state.
- Invalid imports must preserve the existing active theme.

Implement the application in `src/App.jsx` using the `react-js` starter.
Keep the implementation self-contained and do not create dedicated CSS
files.
