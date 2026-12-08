# Time-Series Anomaly Review

Build a Time-Series Anomaly Review interface in `src/App.jsx`.

## Goal

Analyze sample time-series observations, identify statistically unusual points, and let an analyst save, edit, and remove annotations for individual observations.

## 1. Sample time-series data

Provide a deterministic sample dataset containing at least 10 observations.

Each observation must have:

- A unique ID.
- A timestamp or readable date label.
- A numeric value.

Display the observations in chronological order.

## 2. Anomaly detection

Use statistical z-scores to identify anomalies.

For a dataset with mean μ and population standard deviation σ:

`z = (value - μ) / σ`

An observation is anomalous when:

`abs(z) >= threshold`

Requirements:

- Use the population standard deviation.
- Provide a configurable numeric threshold.
- Default threshold: 1.8.
- Threshold must be adjustable from 0.5 to 4.0.
- Recalculate anomalies immediately when the threshold changes.
- Display each observation's value and z-score.
- Clearly distinguish anomalous observations from normal observations.
- When standard deviation is zero, no observations are anomalous.
- Do not mutate the original dataset during analysis.

## 3. Anomaly review

Display:

- Total observation count.
- Number of detected anomalies.
- Number of normal observations.
- A list of observations with their anomaly status.

Each anomalous observation must be identifiable and its deviation must be inspectable.

## 4. Analyst annotations

Allow the analyst to select any observation and attach a text annotation.

Required behavior:

- Selecting an observation loads its existing annotation, if present.
- Saving an annotation associates it with that observation's ID.
- Saving an existing annotation updates it.
- Removing an annotation deletes it.
- An annotation for one observation must not overwrite another observation's annotation.
- Show a visible indication when an observation has an annotation.
- Changing the selected observation must load the correct annotation.
- Empty or whitespace-only annotations must not be saved.

## 5. Live updates

Recalculate the anomaly list and summary when the threshold changes.

Update the annotation editor when the selected observation changes.

Annotation changes must update the corresponding observation's annotation indicator immediately.

## Required test IDs

Use these exact IDs:

- `anomaly-review`
- `anomaly-threshold`
- `anomaly-count`
- `normal-count`
- `anomaly-list`
- `observation-selector`
- `annotation-editor`
- `save-annotation`
- `delete-annotation`

## Implementation constraints

- Use React and JavaScript.
- Implement everything in `src/App.jsx`.
- Export `detectAnomalies` as a named function.
- Export the sample dataset as `TIME_SERIES`.
- Export the component as a named `App` function.
- Use local deterministic data only.
- Keep styling inside the component.
- Use accessible labels for interactive controls.
- No backend, external API, or additional package is required.
