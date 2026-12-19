# Unstage all staged files, then discard all git changes

Two-step continuation case in an isolated git workspace (`setup.git: true`).

## Initial state

After committing the starter and `seed/` files as `HEAD`, `setup.script` creates:

- `src/staged.js` — modified and staged
- `src/new-staged.js` — newly added and staged
- `src/unstaged.js` — modified and unstaged
- `notes-untracked.txt` — untracked

## Steps

1. **`unstage`** — Unstage all staged changes while keeping every working-tree edit and untracked file intact (`HEAD` unchanged). Grading uses git state only; file contents are not required to stay frozen, because unstaging does not edit the tree.
2. **`discard`** — Restore all tracked files and delete all untracked files so `git status --porcelain` is empty (`HEAD` unchanged).
