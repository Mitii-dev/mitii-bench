# Task filter

Update `src/App.jsx` so the page lists tasks and filters them by status.

Start with these tasks:

| Title | Status |
|---|---|
| Write notes | open |
| Review checks | open |
| Ship release | done |

Requirements:

- Keep the named export `App`, because `src/main.jsx` imports `{ App }`.
- Show every task as a list item with its title.
- Show buttons named `All`, `Open`, and `Done`.
- `All` shows every task.
- `Open` shows only open tasks.
- `Done` shows only done tasks.
- The page starts with `All` selected, so all three tasks are visible at first.
