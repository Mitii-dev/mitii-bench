# Collaborative Kanban WIP Limits

Build a collaborative Kanban board in React that enforces work-in-progress (WIP) limits per column and safely handles competing card moves.

Implement the interface in `src/App.jsx`. Use React state; no backend or third-party packages are required.

## Board configuration

Create four columns with these WIP limits:

| Column      | ID          | WIP limit |
| ----------- | ----------- | --------: |
| To Do       | todo        |         5 |
| In Progress | in-progress |         2 |
| Review      | review      |         2 |
| Done        | done        |         5 |

Seed the board with cards distributed across the columns. Initially, In Progress and Review must each contain one card so each has one available slot.

Each card must have a unique ID and title.

## Required behavior

1. Display all columns, their cards, current WIP counts, and WIP limits.
2. Allow a card to be moved from its current column to any other column.
3. A move must be rejected if the destination column is already at its WIP limit.
4. A rejected move must leave the card and all column counts unchanged.
5. A successful move must remove the card from its source and add it to its destination exactly once.
6. Handle competing moves safely:
   - If two different cards are moved into the same column with only one available slot, at most one move may succeed.
   - If two move requests attempt to move the same card from its original column, only the first valid move may succeed.
   - Every move must be validated against the latest board state, not a stale render snapshot.
7. Moving a card out of a column must free one WIP slot.
8. A card must never appear in more than one column.
9. Display clear success or rejection feedback after a move.
10. Do not allow a move to the card's current column.

## Initial cards

Use at least these cards:

- `card-1`: Define onboarding flow — To Do
- `card-2`: Create dashboard layout — To Do
- `card-3`: Add notification settings — To Do
- `card-4`: Implement authentication — In Progress
- `card-5`: Review API contracts — Review
- `card-6`: Prepare release notes — Done

## Required test IDs

- `kanban-board`
- `kanban-column-{columnId}`
- `wip-count-{columnId}`
- `wip-limit-{columnId}`
- `card-{cardId}`
- `move-card-{cardId}-to-{columnId}`
- `move-feedback`

Use the actual column and card IDs in the dynamic test IDs.

## Interface expectations

- Show each column's title and WIP count in `current / limit` format.
- Provide move controls for each card and each eligible destination column.
- Disable or omit the move control for the card's current column.
- Make rejected moves understandable to the user.
- Update the board immediately after successful moves.

Keep styling in `src/App.jsx`. Do not create a separate CSS file.
