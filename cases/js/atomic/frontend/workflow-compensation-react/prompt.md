# Compensating Workflow Actions

Build a React interface in `src/App.jsx` for executing a sequence of asynchronous operations with compensating actions. The workflow must behave like a small saga orchestrator.

## Workflow operations

- Display an ordered list of workflow steps.
- Each step has a forward operation and a corresponding compensation action.
- Include at least three initial steps.
- Allow users to add steps with an operation name and compensation description.
- Each step must support configuring whether its forward operation fails.
- Each step must also support configuring whether its compensation action fails.
- Reject blank operation names or compensation descriptions.

## Forward execution

- Execute operations sequentially in their configured order.
- Simulate each forward operation with a 300ms asynchronous delay.
- A successful operation transitions through `Running` to `Completed`.
- Stop forward execution immediately when an operation fails.
- Mark all operations after the failed operation as `Skipped`.
- Do not execute any later forward operations after a failure.
- Prevent multiple workflow executions from running concurrently.

## Compensation

- When a forward operation fails, execute compensating actions for all previously completed operations.
- Execute compensations in reverse order of successful completion.
- Simulate each compensation with a 300ms asynchronous delay.
- A successful compensation transitions through `Compensating` to `Compensated`.
- A failed compensation transitions to `Compensation Failed`.
- Continue compensating remaining eligible operations even if one compensation fails.
- Never compensate the operation that failed during forward execution.
- Never compensate an operation that was skipped or never completed.

## Workflow states

The workflow must expose these final and transitional states:

- `Idle`
- `Running`
- `Compensating`
- `Succeeded`
- `Failed`
- `Compensation Failed`

Step states:

- `Pending`
- `Running`
- `Completed`
- `Failed`
- `Skipped`
- `Compensating`
- `Compensated`
- `Compensation Failed`

A workflow that encounters a forward failure and successfully compensates every completed operation ends in `Failed`. If any compensation fails, it ends in `Compensation Failed`.

## Reset

- Provide a reset control.
- Reset is disabled while forward execution or compensation is in progress.
- Reset restores all steps to `Pending`, clears the execution log, and returns the workflow to `Idle`.
- Reset must preserve the configured steps and their failure settings.

## Execution log

Display an ordered execution log containing:

- Forward operation start and completion events.
- Forward operation failure events.
- Compensation start, success, and failure events.
- The final workflow outcome.

The log must reflect the actual execution order.

## Required test IDs

- `workflow-engine`
- `workflow-status`
- `workflow-steps`
- `workflow-step`
- `step-name`
- `step-compensation`
- `add-step-name`
- `add-step-compensation`
- `add-step`
- `fail-forward`
- `fail-compensation`
- `run-workflow`
- `reset-workflow`
- `step-status`
- `compensation-status`
- `execution-log`
- `execution-log-entry`

## Implementation constraints

- Implement the interface in `src/App.jsx`.
- Use React and browser APIs only; no external packages.
- Keep styling in `App.jsx`; do not create separate CSS files.
- Handle asynchronous state transitions without stale state overwrites.
- Prevent duplicate workflow execution.
- Clean up pending timers when the component unmounts.
