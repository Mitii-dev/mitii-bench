# Mitii Bench Checks

A practical guide to declaring, running, and extending graders for Mitii Bench cases.

Checks live under `checks:` in each case’s `task.yaml`. The runner compiles them into internal objects, runs them against the agent workspace, and prints a per-check pass/fail report.

---

## Table of contents

1. [Mental model](#1-mental-model)
2. [How results look](#2-how-results-look)
3. [Agent modes and workspace policy](#3-agent-modes-and-workspace-policy)
4. [Quick recipes](#4-quick-recipes)
5. [Suite lifecycle (start / stop / pretest / posttest)](#5-suite-lifecycle-start--stop--pretest--posttest)
6. [Check reference](#6-check-reference)
7. [Declarative UI](#7-declarative-ui)
8. [HTTP and backends](#8-http-and-backends)
8.1 [Accessibility, layout, and AST](#81-accessibility-layout-and-ast)
9. [File and package helpers](#9-file-and-package-helpers)
10. [Authoring patterns](#10-authoring-patterns)
11. [Package layout (for contributors)](#11-package-layout-for-contributors)
12. [Adding a new check type](#12-adding-a-new-check-type)
13. [Hidden tests folder](#13-hidden-tests-folder)

---

## 1. Mental model

```text
task.yaml  checks:[]
    │
    ▼
compileChecks()     # YAML → internal { type, label?, … }
    │
    ▼
verifyCheck()        # run against workspace
    │
    ▼
report: PASS/FAIL + ✓/✗ per check
```

- **YAML keys** are author-facing (`build`, `typecheck`, `ui`, …).
- **Internal types** are what verify runs (`command`, `file_contains`, `ui`, …).
- **Labels** appear in the report (`build`, `typecheck`, `ui`, `browser`) so similar internals stay distinguishable.

Always injected:

| Check | When |
|---|---|
| `agent_exit` | Always (expects Mitii exit code `0`; dry-run forces pass) |
| `workspace_changed` | Auto for `agent.mode: agent` only — see [§3](#3-agent-modes-and-workspace-policy) |

---

## 2. How results look

```bash
pnpm case:dry-run frontend-accessible-modal-next
```

Example pass:

```text
PASS frontend-accessible-modal-next [next-js] (dry-run)
  ✓ agent_exit: dry-run
  ✓ workspace_changed: app/page.jsx
  ✓ build: npm run build -> exit 0 in 4200ms
  ✓ typecheck: npx tsc --noEmit -p tsconfig.json -> exit 0 in 900ms
  ✓ ui: npm test -- __bench__/declarative-ui.test.jsx -> exit 0 in 1100ms
```

Example fail (typecheck only):

```text
FAIL my-ts-case [ts-lib] (dry-run)
  ✓ agent_exit: dry-run
  ✓ workspace_changed: src/index.ts
  ✓ build: npm run build -> exit 0 in 800ms
  ✗ typecheck: npx tsc --noEmit … -> exit 2 in 600ms
```

- Top line `PASS` / `FAIL` = **every** check passed.
- Process exit code is `0` on PASS, `1` on FAIL.
- Use `--keep` to leave the workspace on disk and re-run commands yourself.

---

## 3. Agent modes and workspace policy

Set mode on the task:

```yaml
agent:
  mode: agent   # default — apply / edit files
  # mode: ask
  # mode: plan
```

| Mode | Auto `workspace_changed`? | Typical use |
|---|---|---|
| `agent` | **Yes** (unless you override) | Coding tasks that must edit the starter |
| `ask` | **No** | Q&A / explanation; workspace often unchanged |
| `plan` | **No** | Planning only; no apply |

### Override explicitly

```yaml
# Force require edits even in ask (rare)
agent:
  mode: ask
checks:
  - workspace_changed: true
  - build: true

# Force “must not touch files” (repair / refuse tasks)
agent:
  mode: agent
checks:
  - workspace_changed: false   # compiles to workspace_unchanged
  - build: true
```

`workspace_changed: false` and `workspace_unchanged: true` both mean: fail if the tree changed.

---

## 4. Quick recipes

### 4.1 Frontend easy case (declarative UI)

```yaml
agent:
  mode: agent
checks:
  - build: true
  - ui:
      entry: "app/page.jsx"
      steps:
        - click: { role: button, name: "/open modal/i" }
        - find: { testId: accessible-modal }
        - visible: { testId: accessible-modal }
        - press: Escape
        - waitNot: { testId: accessible-modal }
  - fileMatch:
      file: "app/page.jsx"
      patterns:
        - 'data-testid=["'']accessible-modal["'']'
```

### 4.2 TypeScript library — build + typecheck separate

```yaml
starter: ts-lib
checks:
  - build: true
  - typecheck: true
```

Report shows `✓ build` and `✓ typecheck` as distinct lines.

### 4.3 Combined compile shortcut

```yaml
checks:
  - compile: true
```

Expands to **both** labeled checks (`build` then `typecheck`).

Customize:

```yaml
checks:
  - compile:
      build: true
      typecheck: true
      buildCommand: "npm run build"
      typecheckCommand: "npx tsc --noEmit -p tsconfig.json"
      buildTimeoutMs: 180000
      typecheckTimeoutMs: 120000
```

Typecheck only:

```yaml
checks:
  - compile:
      build: false
      typecheck: true
```

### 4.4 Ask-mode case (no workspace diff)

```yaml
agent:
  mode: ask
checks:
  - build: true
  - typecheck: true
```

No auto `workspace_changed` — ask mode will not fail just because files were untouched.

### 4.5 Backend API — shared server + tests

```yaml
checks:
  - build: true
  - package_deps: [express, zod]
  - pretest:
      command: "node scripts/seed.js"
  - start:
      command: "node src/index.js"
      ready:
        path: /health
        status: 200
      timeoutMs: 15000
  - test:
      command: "node --test tests/api.test.js"
      env:
        BASE_URL: "{baseUrl}"
  - http:
      # reuses suite start — no nested start
      requests:
        - method: GET
          path: /health
          expect:
            status: 200
            bodyContains: ok
  - posttest:
      command: "node scripts/cleanup.js"
  - stop: true
```

Tokens `{port}`, `{baseUrl}`, `{sidecarPort}` are expanded in later commands/env.  
`PORT` and `BASE_URL` are also injected automatically while the suite server is up.  
If you omit `stop:`, the runner still kills leftover processes at the end of the suite.

### 4.5b Single-check HTTP (still supported)

```yaml
checks:
  - http:
      start:
        command: "node src/index.js"
      timeoutMs: 15000
      requests:
        - method: GET
          path: /health
          expect:
            status: 200
```

### 4.6 Classic vitest file (still supported)

```yaml
checks:
  - build: true
  - test:
      command: "npm test -- tests/ui.test.jsx"
      timeoutMs: 60000
  - contains:
      file: "src/App.jsx"
      text: 'data-testid="widget"'
```

---

## 5. Suite lifecycle (start / stop / pretest / posttest)

Use these when several checks need the **same long-lived process** (API server, mock upstream).

| YAML | Role |
|---|---|
| `pretest` | One-shot setup (migrate, seed) — not long-lived |
| `start` | Spawn server, wait until ready, keep it for later checks |
| `test` / `http` / `command` | Run while server is up; get `{port}` / `{baseUrl}` |
| `posttest` | One-shot teardown |
| `stop` | Kill suite server (also auto-cleaned at end of suite) |

### Ready probe

```yaml
- start:
    command: "node src/index.js"
    ready:
      path: /health          # default if omitted: /health
      status: 200
      # or: stdoutContains: "listening"
    timeoutMs: 15000
    env:
      NODE_ENV: test
    sidecar:                 # optional second process
      command: "node mock/upstream.js"
      portEnv: UPSTREAM_PORT
```

### Tokens

| Token / env | Meaning |
|---|---|
| `{port}` / `PORT` | Suite server port |
| `{baseUrl}` / `BASE_URL` | `http://127.0.0.1:{port}` |
| `{sidecarPort}` / `SIDECAR_PORT` | Sidecar port when used |

### Report shape

```text
  ✓ pretest: echo prep -> exit 0…
  ✓ start: ready http://127.0.0.1:52341 (port 52341)
  ✓ test: …
  ✓ http: GET /health -> 200
  ✓ posttest: …
  ✓ stop: stopped
```

`http:` without `start:` reuses the active suite server.  
`http:` **with** its own `start:` still works as a self-contained smoke check.

---

## 6. Check reference

### 6.1 Compile / shell family

| YAML | Report label | Default command |
|---|---|---|
| `build: true` | `build` | `npm run build` |
| `typecheck: true` | `typecheck` | `npx tsc --noEmit -p tsconfig.json` |
| `compile: true` | `build` + `typecheck` | both (see §4.3) |
| `test: { command }` | `test` | `npm test` |
| `browser: { command }` | `browser` | required |
| `command: { run }` | `command` (or `label`) | your shell |

#### `build`

```yaml
- build: true
- build:
    command: "npm run build"
    timeoutMs: 180000
```

#### `typecheck`

```yaml
- typecheck: true
- typecheck:
    command: "npx tsc --noEmit -p tsconfig.json"
    timeoutMs: 120000
```

#### `command` (escape hatch)

```yaml
- command:
    run: "npm run lint"
    exitCode: 0
    timeoutMs: 60000
    stdoutContains: "0 errors"
    label: lint          # optional — shows as ✓ lint
```

---

### 6.2 Workspace

| YAML | Meaning |
|---|---|
| `workspace_changed: true` | Tree must differ from pre-agent snapshot |
| `workspace_changed: false` | Tree must be unchanged |
| `workspace_unchanged: true` | Same as `workspace_changed: false` |

Auto-injected only for `agent.mode: agent` when you do not set either key.

---

### 6.3 Files

| YAML | Meaning |
|---|---|
| `exists: { file }` | Path exists |
| `notExists: { file }` | Path does not exist |
| `contains: { file, text }` | File includes substring |
| `notContains: { file, text }` | File does not include substring |
| `containsAny: { files, text }` | At least one file includes text |
| `fileMatch: { file, patterns }` | Regex match(es) |
| `dirHasFiles: { path, minimum? }` | Directory has ≥ N files |

#### Examples

```yaml
- exists: { file: "app/dashboard/page.jsx" }
- notExists: { file: ".env" }
- contains:
    file: "src/App.jsx"
    text: "useState"
- containsAny:
    files: ["app/page.jsx", "src/App.jsx"]
    text: 'data-testid="widget"'
- fileMatch:
    file: "src/index.ts"
    patterns:
      - "export function greet"
      - "string"
    mode: all          # default; use any for “at least one pattern”
- dirHasFiles:
    path: "app"
    minimum: 2
```

---

### 6.4 Packages (declared, version, installed)

`package_deps` checks `package.json` (dependencies / dev / optional / peer).

**Presence only (legacy form still works):**

```yaml
- package_deps: [zod, multer]
- package_deps:
    packages: [zod]
    file: package.json
```

**Version constraints + optional node_modules install:**

```yaml
- package_deps:
    packages:
      - zod                              # must be declared
      - name: antd
        min: "5.0.0"                     # declared version >= 5.0.0 (^5.12 ok)
        max: "6.0.0"                     # declared version <= 6.0.0
      - name: react
        equals: "18.3.1"                 # numeric match (strips ^/~)
        installed: true                  # also require node_modules/react
    installed: false                     # default for string entries
```

| Field | Meaning |
|---|---|
| `name` | Package name (scoped ok: `@scope/pkg`) |
| `min` | Declared (and installed, if checked) version ≥ this |
| `max` | Declared (and installed, if checked) version ≤ this |
| `equals` | Same major.minor.patch (prefixes like `^` stripped) |
| `installed` | Require `node_modules/<name>/package.json` |

Top-level `installed: true` applies to every string entry (object entries can override).

Report examples:

```text
  ✓ package_deps: ok: zod@^3.22.4, antd@^5.12.0
  ✗ package_deps: zod: declared ^2.0.0 < min 3.0.0
  ✗ package_deps: antd: not installed in node_modules
```

### 6.5 SQLite and workflows

```yaml
- sqlite_query:
    dbPath: data/app.db
    sql: "SELECT COUNT(*) AS n FROM users"
    column: n
    equals: 3
    # or minimum: 1

- workflow:
    path: ".github/workflows/ci.yml"
    requireJobs: [test]
    requireTriggers: [push]
```

---

## 7. Declarative UI

Works with **react-js** and **next-js** starters (Vitest + Testing Library; `__bench__/` is already in Vitest `include`).

Each `ui:` block mounts `entry` once, then runs the steps in order. Use a second `ui:` block when the next scenario needs a fresh page.

`engine` defaults to `jsdom` (Vitest + Testing Library). Set `engine: playwright` to run the same steps in Chromium. Playwright starts Vite, mounts `entry`, and uses one shared browser per workspace with a fresh context for each `ui:` block.

Target any step with `testId`, `role`, `text`, or `label`. Optional extras: `name` (with `role`), `focused`, `visible`, `invalid`, and `timeoutMs` (wait/find, default 3000).

`invalid: true` matches a field marked `aria-invalid="true"`, which is the usual signal that validation failed.

`name` / `text` / `label` values written as `/pattern/flags` become RegExps. Example: `name: "/submit/i"`.

### 7.1 Actions

| Step | What it does | Example |
|---|---|---|
| `click` | Click the target | `click: { testId: submit }` |
| `type` | Clear, then type `value` | `type: { label: Email, value: "a@b.com" }` |
| `clear` | Clear an input | `clear: { testId: email }` |
| `press` | Press a key | `press: Escape` |
| `enter` | Press Enter, optionally after clicking a target | `enter: true` |
| `tab` | Move focus | `tab: true` |
| `focus` | Focus the target | `focus: { testId: email }` |
| `scroll` | Scroll the target into view | `scroll: { testId: results }` |
| `wait` | Pause, or wait until a target appears | `wait: { testId: status }` |

```yaml
- click: { role: button, name: "/save/i" }
- type: { testId: email, value: "a@b.com" }
- type: { testId: age, value: 18 }          # numbers are fine
- clear: { testId: email }
- press: Escape
- press: { key: Enter }
- enter: true
- enter: { testId: email }                 # click the field, then Enter
- tab: true
- tab: { shift: true }
- focus: { testId: email }
- scroll: { testId: results }
- wait: 200                                # milliseconds
- wait: { ms: 200 }
- wait: { testId: status }                 # until it appears
- wait: { role: alert, timeoutMs: 5000 }
- waitNot: { text: Loading }               # until it is gone
```

### 7.2 Assertions

| Step | What it checks | Example |
|---|---|---|
| `expect` | Target is present now | `expect: { testId: panel }` |
| `find` | Wait until the target is present | `find: { testId: status }` |
| `exists` / `check` / `notNull` | Same as `expect` | `exists: { testId: form }` |
| `visible` | Target is present and shown | `visible: { testId: status }` |
| `expectNot` | Target is absent | `expectNot: { testId: status }` |
| `hasText` | Visible text contains this value | `expect: { testId: status, hasText: Saved }` |
| `value` | Input value | `expect: { testId: email, value: "a@b.com" }` |
| `count` | Number of matches | `expect: { role: alert, count: 2 }` |
| `enabled` / `disabled` | Control availability | `expect: { testId: submit, enabled: true }` |
| `checked` | Checkbox or radio state | `expect: { label: Remember, checked: true }` |

```yaml
- expect: { testId: panel }
- expect: { role: dialog, focused: true }
- expect: { testId: status, visible: true }
- find: { testId: status }
- find: { testId: email, invalid: true }
- exists: { testId: form }
- check: { testId: submit }
- notNull: { label: Email }
- visible: { testId: status }
- expect: { testId: email, value: "a@b.com" }
- expect: { testId: status, hasText: Saved }
- expect: { role: alert, count: 2 }
- expect: { testId: submit, enabled: true }
- expect: { label: Remember, checked: true }
- expectNot: { text: Loading }
- expectNot: { testId: status }
```

### 7.3 Easy examples

Open a dialog, then close it:

```yaml
- ui:
    entry: "src/App.jsx"
    steps:
      - click: { role: button, name: "/open/i" }
      - find: { role: dialog }
      - visible: { role: dialog }
      - press: Escape
      - waitNot: { role: dialog }
```

Fill a form and wait for the result:

```yaml
- ui:
    entry: "src/App.jsx"    # or app/page.jsx
    timeoutMs: 60000
    steps:
      - expect: { testId: signup-form }
      - expectNot: { testId: form-status }
      - focus: { testId: email }
      - type: { testId: email, value: "a@b.com" }
      - type: { testId: age, value: 18 }
      - click: { testId: submit }
      - find: { testId: form-status }
      - visible: { testId: form-status }
```

Invalid submit should mark the field invalid and keep success status hidden:

```yaml
- ui:
    entry: "src/App.jsx"
    steps:
      - click: { testId: submit }
      - find: { testId: email, invalid: true }
      - expectNot: { testId: form-status }
```

If the form announces the error, `find: { role: alert }` works the same way.

Use one `ui:` block per scenario so each check starts from a fresh render.

Run the same steps in a real browser:

```yaml
- ui:
    engine: playwright
    entry: "src/App.jsx"
    viewport: { width: 1280, height: 800 }
    steps:
      - type: { label: Email, value: "a@b.com" }
      - click: { role: button, name: "/submit/i" }
      - find: { testId: form-status }
      - expect: { testId: form-status, hasText: Saved }
```

### 7.4 testIds shorthand

```yaml
- testid:
    entry: "src/App.jsx"
    ids: [theme-toggle, theme-label]
```

Equivalent to mounting the entry and `expect: { testId }` for each id.

### 7.5 What happens at runtime

jsdom engine:

1. Writes `__bench__/declarative-ui.test.jsx`
2. Runs `npm test -- __bench__/declarative-ui.test.jsx`
3. Deletes the generated file
4. Report label: `ui`

Playwright engine:

1. Starts the workspace Vite server
2. Mounts `entry` in Chromium
3. Runs the YAML steps
4. On failure, writes screenshot, DOM, console, and step details under `__bench__/artifacts/`

Each check result includes `status`: `pass`, `fail`, `timeout`, `error`, or `flaky`.

The suite records `durationMs`, `attempts`, and `firstRunPassed`. Retries are off by default. When a retry is enabled and a later attempt passes, the first-run failure stays in the score and the status becomes `flaky`.

Keep `test:` for behavior these steps cannot express, such as network mocks or assertions on computed values. The default score still uses the first run.

### 8.1 Accessibility, layout, and AST

These checks are opt-in. Use them only when the prompt asks for that quality.

Accessibility runs axe-core in Chromium against the mounted entry. By default it fails on `serious` and `critical` violations.

```yaml
- accessibility:
    entry: src/App.jsx
    engine: axe
    standard: wcag21aa
    include: [form]
```

Layout mounts the entry at each viewport and checks for horizontal overflow.

```yaml
- layout:
    entry: src/App.jsx
    viewports:
      - name: desktop
        width: 1280
        height: 800
      - name: mobile
        width: 390
        height: 844
    assertions:
      - noHorizontalOverflow: true
```

### 8.2 Visual and security

`visual:` captures a screenshot of the mounted entry. When `baseline` is set, it compares against a PNG. Put baselines in `tests/` so they are injected only at check time.

```yaml
- visual:
    entry: src/App.jsx
    baseline: tests/baselines/home.png
    maxDiffRatio: 0.01
    viewport: { width: 1280, height: 800 }
```

`security:` scans source files for committed secrets.

```yaml
- security:
    scanSecrets: true
    paths: [src]
```

AST checks source structure without depending on exact wording.

```yaml
- ast:
    file: src/App.jsx
    assertions:
      - syntaxValid: true
      - hasImport: react
      - hasExport: default
```

---

## 8. HTTP and backends

```yaml
- http:
    start:
      command: "node src/index.js"
      env:
        NODE_ENV: test
    sidecar:                    # optional second process
      command: "node mock/upstream.js"
      portEnv: UPSTREAM_PORT
    timeoutMs: 15000
    requests:
      - method: POST
        path: /items
        json: { name: "a" }
        headers:
          authorization: "Bearer t"
        expect:
          status: 201
          jsonType: object
          jsonSubset: { name: "a" }
          jsonPaths: [id]
          bodyContains: "a"
          headers:
            content-type: application/json
```

Placeholders in start command / env: `{port}`, `{sidecarPort}`.

Single-request form still works:

```yaml
- http:
    start:
      command: "node src/index.js"
    request:
      path: /health
    expect:
      status: 200
```

---

## 9. File and package helpers

Prefer **behavior** (`ui`, `http`, `test`) over long `contains` piles. Use file helpers for:

- Contract markers (`data-testid=…`)
- Config presence (`exists`)
- Forbidden secrets (`notExists: .env`)
- Required deps (`package_deps`)

---

## 10. Authoring patterns

### Agent apply case (default)

```yaml
agent:
  mode: agent
checks:
  - build: true
  - ui: { … }
```

`workspace_changed` is auto-added.

### Ask / plan case

```yaml
agent:
  mode: ask
checks:
  - build: true
  - typecheck: true
```

No workspace diff unless you add it.

### Compile-only case

```yaml
checks:
  - compile: true
```

or separate:

```yaml
checks:
  - build: true
  - typecheck: true
```

### React vs Next

Use **separate case folders** and the matching starter (`react-js` vs `next-js`). Point `ui.entry` at `src/App.jsx` or `app/page.jsx`.

---

## 11. Package layout (for contributors)

Checks are modular under `@mitii-bench/checks`:

```text
packages/checks/src/
  index.js                 # public exports
  compile/index.js         # YAML → internal checks (+ mode policy)
  verify/index.js          # dispatch + registerCheck()
  shared/
    result.js / process.js / snapshot.js
    suite.js               # createSuiteState, startSuiteServer, tokens
  builtins/                # one module per concern
    start.js / stop.js / pretest.js / posttest.js
    build.js / typecheck.js / compile-health.js
    command.js / test.js / browser.js
    ui-check.js / ui.js / ui-playwright.js / testid.js
    accessibility.js / layout.js / ast.js
    exists.js / not-exists.js / contains*.js / file-match*.js
    workspace-changed.js / workspace-unchanged.js
    http-check.js / http.js
    sqlite-query.js / sqlite-db.js
    package-deps.js
    workflow.js
    agent-exit.js
```

Each builtin typically exports:

- `tryCompile(item)` → internal check object, array, or `null`
- `verify(check, context)` → `{ passed, details, … }`
- `type` / `yamlKey` for discovery

Root files like `compile.js`, `verify.js`, `ui.js` are thin compatibility shims.

---

## 12. Adding a new check type

1. Add Zod shape to `CheckItemSchema` in [`packages/schema/src/task.js`](../packages/schema/src/task.js).
2. Add `packages/checks/src/builtins/<name>.js` with `tryCompile` + `verify`. Keep helpers in nearby files when the check grows.
3. Match the check module interface in [`packages/checks/src/interfaces/check-module.js`](../packages/checks/src/interfaces/check-module.js), then register the module in [`packages/checks/src/builtins/index.js`](../packages/checks/src/builtins/index.js) (`compilers` + `verifiers`).
4. Document it in this file (reference + example).
5. Add a compile/verify unit test under `packages/checks/test/`.

Old cases keep working — new types are opt-in per `task.yaml`.

---

## 13. Seed and hidden tests

### `seed/` (optional starting overlay)

Case-local `seed/` is copied onto the starter **before** the agent runs (and before `solution/` in dry-run):

```text
starter  →  seed/  →  (agent | solution/)  →  tests/
```

Use it for buggy/partial implementations or scenario files without forking a new starter. Keep it a delta — not a full repo copy. See [AUTHORING.md](./AUTHORING.md).

### `tests/` (hidden)

Case-local `tests/` is copied into the workspace **only at check time** (after the agent finishes, or after dry-run applies `solution/`).

Prefer:

| Family | Prefer |
|---|---|
| Easy frontend | `ui:` / `testid:` in YAML |
| Frontend with async UI | `ui:` with `wait` / `find` / `visible` |
| Frontend beyond the UI steps | `tests/ui.test.jsx` + `test:` |
| Backend | `tests/api.test.js` + `http:` |

---

## Local verify commands

```bash
pnpm case:validate
pnpm case:dry-run <case-id>
pnpm --filter @mitii-bench/checks test
```
