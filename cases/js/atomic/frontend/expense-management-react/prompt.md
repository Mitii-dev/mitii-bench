# Expense Management

Build an expense-claim management application in `src/App.jsx` using the provided React starter.

## Expense claims

- Display an expense dashboard containing claims, their employees, categories, dates, amounts, and statuses.
- Allow an employee to create an expense claim with:
  - Employee
  - Description
  - Category
  - Expense date
  - Currency
  - Amount before tax
  - Tax rate
  - Receipt attachment
- Support USD, EUR, GBP, and INR.
- Calculate tax as `amount * taxRate / 100`.
- Calculate the claim total as `amount + tax`.
- Convert the total to USD using these fixed rates:
  - USD: 1.00
  - EUR: 1.10
  - GBP: 1.27
  - INR: 0.012
- Display the amount, tax, total in the original currency, and USD equivalent.
- Display the uploaded receipt filename. Do not require a remote upload service.

## Policy validation

Apply these category limits to the total converted to USD:

| Category | Maximum |
| -------- | ------: |
| Meals    |     $75 |
| Travel   |    $500 |
| Supplies |    $300 |
| Lodging  |    $400 |

- A receipt is mandatory when the USD equivalent exceeds $75.
- Prevent submission when the category limit is exceeded.
- Prevent submission when a required receipt is missing.
- Show a clear validation message and do not create a claim when validation fails.
- Claims that pass validation are submitted with status `Submitted`.

## Approval workflow

- Show all submitted claims in an approval queue.
- Allow an approver to approve or reject a submitted claim.
- Rejecting a claim requires a non-empty rejection reason.
- Approved claims must no longer appear in the approval queue.
- Rejected claims must retain their rejection reason.
- Do not allow already processed claims to be approved or rejected again.

## Reimbursement

- Approved claims can be marked as reimbursed.
- Marking a claim as reimbursed changes its status to `Reimbursed`.
- Only approved claims can be reimbursed.
- Reimbursed claims must no longer offer the reimbursement action.

## Audit history

Record an audit entry for:

- Claim submission
- Claim approval
- Claim rejection, including its reason
- Claim reimbursement

Each entry must identify the claim, action, actor, and timestamp. New entries must appear first.

## Required interface

Provide these test IDs:

- `expense-dashboard`
- `claim-form`
- `employee`
- `description`
- `category`
- `expense-date`
- `currency`
- `amount`
- `tax-rate`
- `receipt-file`
- `claim-tax`
- `claim-total`
- `claim-usd-total`
- `policy-message`
- `submit-claim`
- `claim-list`
- `approval-queue`
- `reject-claim`
- `rejection-reason`
- `confirm-rejection`
- `audit-history`
- `reimbursement-list`
- `mark-reimbursed`

Use `data-testid="approve-claim"` for approval actions.

## Implementation constraints

- Implement the application in `src/App.jsx`.
- Use React state for interactive behavior.
- Keep the application self-contained; no backend or external upload service is required.
- Use accessible labels and controls.
- Keep the seeded data and currency rates deterministic.
