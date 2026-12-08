# Fraud Detection Rule Simulator

Build a Fraud Detection Rule Simulator in `src/App.jsx`.

## Goal

Evaluate sample financial transactions against configurable fraud detection rules and explain the risk signals responsible for each transaction's risk score.

## Requirements

### 1. Transaction selection

Display a transaction selector containing at least four sample transactions.

Each transaction must include:

- Transaction ID
- Merchant
- Amount
- Country
- Number of recent transactions
- Whether the device is new

Selecting a transaction must update its evaluation immediately.

### 2. Configurable fraud rules

Provide four configurable rules:

1. High transaction amount
2. Transaction velocity
3. International transaction
4. New device

Each rule must support:

- Enable/disable.
- Configurable risk weight from 0 to 100.

The high transaction amount rule must have an editable amount threshold.

The transaction velocity rule must have an editable recent-transaction threshold.

The international transaction rule triggers when the transaction country is not `US`.

The new device rule triggers when the transaction uses a new device.

Disabled rules must never trigger.

### 3. Risk evaluation

Evaluate the selected transaction against all enabled rules.

A triggered rule contributes its configured risk weight to the total risk score.

The total score must be capped at 100.

Risk levels:

- Low: 0–29
- Medium: 30–59
- High: 60–100

### 4. Risk explanations

For every triggered rule, display:

- Rule name
- Risk weight contributed
- A clear explanation of why the rule triggered

Do not display disabled or non-triggered rules as triggered signals.

When no rules trigger, display an appropriate no-risk-signals message.

### 5. Live updates

Recalculate the evaluation immediately when:

- A different transaction is selected.
- A rule is enabled or disabled.
- A rule threshold changes.
- A rule risk weight changes.

## Required test ID

The root simulator element must have:

`data-testid="fraud-rule-simulator"`

## Implementation constraints

- Use React and JavaScript.
- Implement everything in `src/App.jsx`.
- Use local sample data. No backend or external API is required.
- Keep styling inside the React component.
- Use accessible labels for all form controls.
- Export the component using the starter's expected `App` export convention.
