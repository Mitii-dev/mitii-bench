# Projects: multi-step benchmarks

A project is a series of small cases that all work in **one shared workspace**. The agent builds a
product step by step. Each step has a short prompt and hidden tests, and after each step the
checks of every earlier step run again as regressions.

Example: [`cases/js/projects/dummyjson-shop`](../cases/js/projects/dummyjson-shop/README.md).

## Commands

```bash
pnpm projects                                              # list projects
pnpm project:dry-run dummyjson-shop                        # reference solutions, no LLM
pnpm project:dry-run dummyjson-shop --step-from=3 --step-to=3   # one step from a checkpoint
pnpm bench --project=dummyjson-shop                        # the agent builds every step
pnpm bench --project=dummyjson-shop --step-from=4          # agent from step 4 (steps 1-3 = reference)
```

Flags use the `--key=value` form:

| Flag | Meaning |
| --- | --- |
| `--step-from=N` | Start at step N. Steps before N are replayed from their seed and reference solution. |
| `--step-to=N` | Stop after step N. |
| `--continue-on-fail` | Keep going after a failed step (by default the run stops at the first failure). |
| `--allow-solution-fallback` | If Mitii can't be started, apply the reference solution instead. |
| `--json` | Print the raw report instead of the readable summary. |

Reports are written to `reports/runs/<runId>/cases/`: one file per step plus a project summary. The
workspace is kept under `.workspaces/<runId>/<projectId>` so you can inspect what the agent built.

## Layout

```text
cases/{ecosystem}/projects/{projectId}/
  manifest.json
  README.md
  steps/
    01-first-step/   task.yaml, prompt.md, README.md, seed/, solution/, tests/
    02-next-step/    ...
```

`manifest.json`:

```json
{
  "projectId": "dummyjson-shop",
  "starter": "react-js",
  "cumulative": true,
  "isolateNodeModules": true,
  "sequence": [
    { "step": 1, "caseDir": "steps/01-login-fetch" },
    { "step": 2, "caseDir": "steps/02-axios-client", "regression": true }
  ]
}
```

- `cumulative` (default `true`): after each step, rerun the checks of every earlier step (except
  `agent_exit` and `workspace_changed`). The results show as `regression: N/M`.
- `regression: false` on a step skips the earlier-step checks for that step.
- `isolateNodeModules` (default `true`): copy the starter's `node_modules` into the workspace instead of
  linking it, so steps can run `npm install <pkg>` without changing the shared starter. This costs
  about 8s per run.

Project steps are not standalone cases: `pnpm cases` and `pnpm bench` without `--project` skip
`cases/*/projects/**`. `pnpm case:validate` still loads and validates every step.

## How a run works

1. Create the workspace from the starter, copying `node_modules` if `isolateNodeModules` is set.
2. For `--step-from=N`, apply the seed and solution of steps 1..N-1 (a checkpoint).
3. For each step:
   1. Apply the step's `seed/` and `setup` (`mock`, `script`). With `setup.git` on step 1, a baseline
      commit is made after the first seed.
   2. Take a file snapshot, run the agent (or apply the solution in a dry-run), and take another snapshot.
      `agent_exit` and `workspace_changed` are graded on this step's real exit code and changes.
   3. Copy the hidden `tests/` of steps 1..N into `workspace/tests/`, run the checks and regressions,
      then delete exactly those files (and restore any agent file they overwrote). The agent never
      sees hidden tests in later steps.

## Authoring tips

- **Short prompts.** One feature per step, in about 10-15 lines: goal, endpoints, storage keys and
  test ids. Shared conventions (base URL, router, helpers, id rules) go once into a `PRODUCT.md` in
  step 1's seed.
- **Seed only in step 1** (usually). Later steps build on whatever the agent wrote before.
- **Shared test helpers.** Hidden tests of all earlier steps are present at check time, so put
  shared helpers and fixtures in step 1's `tests/support/` and `tests/fixtures/`.
- **Mock the network.** Hidden tests must be offline and deterministic. For HTTP apps use MSW
  (`msw/node` intercepts both `fetch` and axios's XHR in Vitest's jsdom). Check request shape inside the
  handlers, and spy on `fetch` to tell transports apart. The agent can still use the live API while
  developing.
- **Fresh app per test.** Call `vi.resetModules()` and re-import `src/App.jsx` in each test, like a
  page load, so module-level state can't leak between tests.
- **Solutions are per step.** A step's `solution/` only holds the files that step changes. Scripts that
  install packages use `solutionScript` with `$BENCH_CASE_DIR` (the step folder):

  ```yaml
  solutionScript: |
    set -e
    cp -R "$BENCH_CASE_DIR/solution/." .
    npm install axios@^1 --no-audit --no-fund --loglevel=error
  ```

- **Verify:**
  - the full dry-run passes
  - each step passes alone (`--step-from=N --step-to=N`)
  - each step's tests fail on the previous step's solution
  - deliberately broken versions of the solution make the tests fail
