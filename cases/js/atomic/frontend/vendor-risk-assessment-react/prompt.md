# Vendor Risk Assessment Workspace

Build a Vendor Risk Assessment Workspace in `src/App.jsx` using React.

The workspace must allow a user to assess vendors against configurable
risk criteria, attach evidence, manage mitigation actions, and maintain
a review history.

## 1. Vendor workspace

- Display a vendor list with vendor name, category, current risk score,
  and risk level.
- Selecting a vendor must show its complete assessment workspace.
- Show the selected vendor's name, category, owner, and last review date.
- Include at least three seeded vendors with different risk profiles.
- The selected vendor must be visually distinguishable.

Required test IDs:

- `vendor-risk-workspace`
- `vendor-list`
- `vendor-detail`

## 2. Risk criteria and scoring

- Display configurable assessment criteria.
- Each criterion must have a name, weight, and vendor score.
- Criterion weights must be positive numbers.
- The total weight must equal 100 before an assessment can be saved.
- Allow users to add criteria and edit existing criterion weights.
- Allow vendor scores from 1 to 5 for each criterion.
- Recalculate the vendor's weighted score when a criterion score or
  weight changes.
- Normalize the weighted score to a percentage from 0 to 100.
- A higher score represents lower risk.
- Use these risk levels:
  - Low: score >= 80
  - Medium: score >= 60 and < 80
  - High: score < 60
- Missing criterion scores must not be treated as a passing score.
  The assessment cannot be saved until all criteria have a score.

Required test IDs:

- `criteria-panel`
- `risk-score`
- `risk-level`
- `criterion-weight-<criterion-id>`
- `criterion-score-<criterion-id>`
- `add-criterion`
- `save-assessment`

## 3. Evidence management

- Display evidence records for the selected vendor.
- Each record must show its title, evidence type, date, and status.
- Allow users to add evidence with a title, type, and status.
- Evidence status must be one of `Pending`, `Verified`, or `Rejected`.
- Reject submissions with missing required fields.
- New evidence must appear immediately in the selected vendor's list.

Required test IDs:

- `evidence-panel`
- `evidence-title`
- `evidence-type`
- `evidence-status`
- `add-evidence`

## 4. Mitigation actions

- Display mitigation actions for the selected vendor.
- Each action must show its title, owner, due date, and status.
- Status must be one of `Open`, `In Progress`, or `Completed`.
- Allow users to add a mitigation action with a title, owner, and due
  date.
- Allow users to change an action's status.
- New and updated actions must appear immediately.

Required test IDs:

- `mitigation-panel`
- `mitigation-title`
- `mitigation-owner`
- `mitigation-due-date`
- `add-mitigation`
- `mitigation-status-<action-id>`

## 5. Review history

- Display review records in chronological order, newest first.
- Each review must show its date, reviewer, score, and notes.
- Allow users to add a review note for the selected vendor.
- Adding a review must capture the current assessment score.
- Adding a review must update the vendor's last review date.
- Reject a review with empty notes.

Required test IDs:

- `review-history`
- `review-notes`
- `reviewer-name`
- `add-review`

## 6. Assessment validation

- Do not save an assessment if criterion weights do not total 100.
- Do not save an assessment if any criterion score is missing or
  outside the range 1–5.
- Show a visible validation message when saving is blocked.
- A successful save must update the vendor's displayed score and risk
  level.
- Switching vendors must show that vendor's own criteria scores,
  evidence, mitigations, and review history.

## Constraints

- Implement the application in `src/App.jsx`.
- Use React state for interactive behavior.
- Keep styling in `src/App.jsx`; do not create a separate CSS file.
- Use semantic form controls with associated labels.
- Use the exact test IDs listed above.
- Do not use external UI libraries.
