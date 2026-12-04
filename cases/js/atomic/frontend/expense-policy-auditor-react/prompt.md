# Expense Policy Audit Engine

Build an Expense Policy Audit Engine that evaluates employee expense submissions against configurable spending limits, category restrictions, receipt requirements, and exception rules.

Implement the application in `src/App.jsx` using React. Use deterministic sample data and client-side state; no backend or additional packages are required.

## Requirements

### 1. Expense Submissions

Display an expense submission list containing:

- Expense reference
- Employee
- Merchant
- Category
- Amount
- Submission date
- Receipt availability
- Current evaluation status

Include at least five sample submissions with different categories, amounts, and receipt conditions.

Allow users to select a submission and inspect its details.

### 2. Policy Configuration

Provide editable policy settings for:

- Maximum allowed amount for each expense category
- Restricted expense categories
- Minimum amount at which a receipt is required

Changes must affect subsequent evaluations without requiring a page reload.

Reject invalid policy values, including negative or non-numeric spending limits and negative receipt thresholds. Do not save invalid values.

### 3. Exception Rules

Allow users to create and remove exception rules.

Each exception rule must contain:

- Expense category
- Merchant
- Maximum amount covered by the exception
- Business justification
- Active or inactive state

An exception matches only when the rule is active and both the expense category and merchant match. The expense amount must not exceed the exception's maximum amount.

An exception can waive a category spending limit only. It must never override a restricted-category rule or a missing required receipt.

### 4. Expense Evaluation

Evaluate an individual selected expense and provide an action to evaluate all submissions.

Apply these rules:

1. An expense in a restricted category is a policy violation.
2. An expense above its category limit is a policy violation unless a matching active exception covers the amount.
3. A receipt is required when the expense amount is greater than or equal to the configured receipt threshold.
4. Missing a required receipt is a policy violation.
5. A matching exception that waives a category limit produces a `Needs Review` result when no other violation exists.
6. An expense with no violations and no applied exception is `Compliant`.
7. Any expense with one or more violations is `Policy Violation`, even if an exception was applied.

Display the evaluation result and the reasons behind it. Do not silently approve or discard a submission.

### 5. Audit Log

Record meaningful actions, including:

- Expense evaluations
- Policy configuration changes
- Exception creation
- Exception removal
- Bulk evaluation

Each audit entry must include an action, a description, and a timestamp. New entries must appear first.

## Behavior

- Policy changes must be used by the next evaluation.
- Inactive exceptions must not match.
- Exceptions must match both category and merchant.
- An exception must not apply when the expense exceeds its configured maximum.
- Restricted categories and receipt requirements take precedence over exceptions.
- Bulk evaluation must evaluate every submission using the current policy and exception configuration.
- Display useful feedback when an action cannot be completed.
- Provide a way to restore the initial demo data and configuration.

## Interface

Organize the application into these areas:

- Expense Submissions
- Policy Configuration
- Exception Rules
- Audit Log

Use accessible labels for all form controls and clear status text for evaluation outcomes.

Keep styling in `src/App.jsx`. Do not add a separate CSS file.

The application must work with the React starter and must not require a backend.
