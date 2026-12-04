# Claims Adjudication Workbench

Build a claims adjudication workbench in React that allows an insurance operations team to process submitted claims from initial validation through evidence review, final decisions, and appeals.

Implement the application in `src/App.jsx` using React state. Do not require a backend or external API.

## 1. Claims dashboard

Display a dashboard with:

- Total claims.
- Pending review.
- Approved claims.
- Denied claims.
- Claims requiring more information.
- A claims table containing claim reference, claimant, claim type, submitted amount, submission date, and current status.

Provide:

- Search by claim reference or claimant.
- Filtering by claim status and claim type.
- A selectable claim that opens its detailed workbench.
- Clear empty states when no claims match the filters.

## 2. Claim validation

Each claim must include validation information covering:

- Claimant identity.
- Policy validity.
- Coverage eligibility.
- Incident date.
- Claimed amount.

Display validation results with clear pass/fail states.

Allow an adjudicator to run validation. A claim with failed validation must not be approved or denied until the failed requirements are resolved. Show actionable validation messages.

## 3. Evidence review

Display the selected claim's evidence documents with:

- Document name and type.
- Submission date.
- Review status.
- Reviewer notes.

Support evidence statuses:

- Pending Review.
- Accepted.
- Rejected.
- Additional Information Required.

Allow an adjudicator to review each evidence item, change its status, and record notes. Evidence decisions must persist in application state.

Do not allow final adjudication while required evidence is pending review or rejected. Evidence marked as requiring additional information must also prevent a final decision.

## 4. Adjudication

Provide a decision panel with:

- Claim amount.
- Eligible coverage amount.
- Recommended decision or review summary.
- Decision options: Approved, Denied, or More Information Required.
- Required decision rationale.
- More Information Required may be recorded even when validation checks
  fail or required evidence is incomplete.
- Approved and Denied decisions require successful validation and
  completed review of all required evidence.
- Every decision must include a non-empty rationale.

Rules:

- A decision requires a non-empty rationale.
- Approval requires successful validation and all required evidence to be accepted.
- Denial requires successful validation and completed evidence review.
- More Information Required must record the outstanding information needed.
- Once a final decision is recorded, preserve the decision and its rationale.

## 5. Appeals

Allow a denied claim to receive an appeal.

An appeal must include:

- Appeal reason.
- Submission date.
- Appeal status.
- Reviewer notes.
- Appeal decision.

Support appeal states:

- Submitted.
- Under Review.
- Upheld.
- Overturned.

Allow an adjudicator to review an appeal and resolve it as Upheld or Overturned with a mandatory rationale.

An overturned appeal must update the original claim status to Approved. An upheld appeal must retain the original Denied status.

Prevent duplicate active appeals for the same claim.

## 6. Audit history

Record important workflow actions, including:

- Validation runs.
- Evidence review changes.
- Adjudication decisions.
- Appeal submissions.
- Appeal resolutions.

Each audit entry must include the claim reference, action, description, and timestamp.

Display the selected claim's audit history in chronological order.

## 7. Interaction and state requirements

- Seed the application with multiple claims in different workflow states.
- Include claims with different claim types, amounts, validation results, and evidence states.
- Selecting a claim must display its associated evidence, decision information, appeals, and audit history.
- All actions must update React state and immediately update the interface.
- Provide clear success, validation, and error feedback.
- Include a way to return to the claims dashboard.
- Include a reset action that restores the initial demo data.
- Use semantic HTML, accessible labels, and keyboard-operable controls.

Keep all implementation and styling in `src/App.jsx`. Do not create a separate CSS file.
