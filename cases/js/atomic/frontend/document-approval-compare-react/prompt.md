# Document Approval Comparison

Build a document revision comparison interface that allows reviewers to inspect changes between two document versions, record approval decisions, and track unresolved changes.

Implement the application in `src/App.jsx` using React.

## Requirements

1. Display document information, including its title, previous revision, current revision, and review status.
2. Display individual document changes with:
   - A unique change identifier.
   - A section or clause name.
   - Previous revision content.
   - Updated revision content.
   - A visual distinction between removed and added content.
3. Provide a reviewer name input.
4. Allow reviewers to approve individual changes.
5. Allow reviewers to request changes for individual items with a mandatory comment.
6. Record the reviewer name and decision for each reviewed item.
7. Display the current decision status for each change:
   - Pending
   - Approved
   - Changes requested
8. Display the total number of changes, approved changes, and unresolved changes.
9. Allow filtering changes by:
   - All
   - Pending
   - Approved
   - Changes requested
   - Unresolved
10. Update the summary and review status immediately after a decision.
11. Allow an already reviewed item to be reviewed again, replacing its previous decision.
12. Prevent decisions when the reviewer name is empty or contains only whitespace.
13. Prevent a changes-requested decision when its comment is empty or contains only whitespace.

## Behavior

- Initialize the document with at least four sample changes.
- All changes must initially have Pending status.
- Both approval and changes-requested decisions must record the reviewer.
- Pending and Changes requested items count as unresolved.
- Only Approved items count as resolved.
- Filtering must not remove or modify the underlying document changes.
- Changing a decision must update all relevant counts.
- Validation errors must be visible to the user.
- The application must work entirely with local React state. No backend or external API is required.

## Interface and test IDs

Use these exact `data-testid` attributes:

- `document-approval-compare` — main application.
- `reviewer-name` — reviewer name input.
- `total-count` — total changes.
- `approved-count` — approved changes.
- `unresolved-count` — unresolved changes.
- `change-item` — individual change container.
- `change-status` — individual change status.
- `change-comment` — changes-requested comment input.
- `approve-change` — approval action.
- `request-changes` — request changes action.
- `review-error` — validation error.
- `filter-all` — all changes filter.
- `filter-pending` — pending changes filter.
- `filter-approved` — approved changes filter.
- `filter-changes-requested` — changes requested filter.
- `filter-unresolved` — unresolved changes filter.

Keep the implementation accessible, with appropriate labels and semantic HTML.

Do not create dedicated CSS files. Keep the implementation and necessary styling in `src/App.jsx`.
