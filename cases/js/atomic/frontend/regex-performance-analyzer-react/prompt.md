# Regex Performance Analyzer

Build a React interface that analyzes regular expressions for potential catastrophic backtracking and tests patterns against generated adversarial inputs.

Implement the feature in `src/App.jsx`.

## Required capabilities

### 1. Pattern configuration

- Provide a regular expression pattern input.
- Provide a flags input.
- Validate the pattern and flags before analysis.
- Display a readable validation error for invalid patterns.
- Do not execute invalid patterns.

### 2. Static risk analysis

Identify common structural patterns associated with catastrophic backtracking, including:

- Nested quantifiers, such as `(a+)+` or `(a*)*`.
- Quantified alternations with potentially overlapping branches, such as `(a|aa)+`.
- Repeated wildcard quantifiers, such as `.*.*`.

Display:

- A risk level: `High`, `Medium`, or `Low`.
- The reason for the assessment.
- A clear explanation that static analysis is heuristic and does not prove a pattern safe or unsafe.

### 3. Adversarial input testing

- Allow the user to configure a short repeated seed string.
- Generate failing inputs by repeating the seed and appending a character that prevents a complete match.
- Test progressively increasing input lengths.
- Display each tested input length and its execution duration in milliseconds.
- Mark a test as timed out if it exceeds the execution time limit.
- Execute regex tests in a Web Worker so a potentially expensive pattern cannot freeze the React UI.
- Terminate the worker when the time limit is exceeded.
- Do not execute the regex on the main thread as a fallback.

### 4. Results

- Display the static risk assessment separately from runtime measurements.
- Display a warning when a test times out.
- Display a useful error if the browser does not support Web Workers.
- Allow the user to run the analysis again after changing the pattern.

## Required test IDs

Use these exact `data-testid` values:

- `regex-analyzer`
- `regex-pattern`
- `regex-flags`
- `adversarial-seed`
- `analyze-regex`
- `pattern-error`
- `risk-level`
- `risk-reason`
- `analysis-disclaimer`
- `analysis-results`
- `analysis-error`
- `test-result`
- `test-timeout`
- `tested-length`
- `execution-time`

Each result row must use `test-result`, and expose its input length and execution duration using `tested-length` and `execution-time`.

## Constraints

- Implement everything in `src/App.jsx`.
- Keep the interface and state local to the component.
- Do not use external regex-analysis packages.
- Never run potentially catastrophic regex execution on the main thread.
- Clean up workers and timers when analysis completes, times out, or the component unmounts.
