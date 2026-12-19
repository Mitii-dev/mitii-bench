# Mitii Bench Checks

This guide explains how to grade a case.

A check is a small rule in `task.yaml`. After the agent finishes, Mitii Bench runs every check against the files the agent left behind. The case passes only when every check passes.

Write checks for what the prompt asks. Prefer behavior: what the page does, what the API returns, whether the project builds. Use file text checks only for names the prompt itself requires.

---

## Contents

1. [How checks work](#1-how-checks-work)
2. [How to run checks](#2-how-to-run-checks)
3. [How to write checks](#3-how-to-write-checks)
4. [What each check does](#4-what-each-check-does)
5. [How to find UI elements](#5-how-to-find-ui-elements)
6. [UI actions and assertions](#6-ui-actions-and-assertions)
7. [Ways to test](#7-ways-to-test)
8. [Sample cases](#8-sample-cases)
9. [Results](#9-results)
10. [Seed files and hidden tests](#10-seed-files-and-hidden-tests)
11. [Adding a new check type](#11-adding-a-new-check-type)

---

## 1. How checks work

```text
task.yaml
  checks:
    - build: true
    - ui: ...
        |
        v
   run each check
        |
        v
   PASS or FAIL
```

Put checks under `checks:` in the case `task.yaml`.

Two checks are added for you:

| Check | When it runs | What it means |
|---|---|---|
| `agent_exit` | Always | The agent process must exit with code `0`. Dry-run marks this as passed. |
| `workspace_changed` | Default `agent` mode | The agent must change at least one file. |

`ask` and `plan` modes do not add `workspace_changed`.

---

## 2. How to run checks

Validate every case:

```bash
pnpm case:validate
```

Apply the known-good `solution/` and run the same checks:

```bash
pnpm case:dry-run <case-id>
```

Example:

```bash
pnpm case:dry-run frontend-antd-form-validation
```

Run the checks package tests:

```bash
pnpm --filter @mitii-bench/checks test
```

A passing dry-run means the solution satisfies the checks. It does not compare the agent files with `solution/`.

---

## 3. How to write checks

Start with the prompt. List the things a correct answer must do. Then pick the check that can see that behavior.

A simple React case:

```yaml
checks:
  - build: true
  - exists:
      file: src/App.jsx
  - ui:
      entry: src/App.jsx
      steps:
        - expect: { role: button, name: Save }
        - click: { role: button, name: Save }
        - find: { text: Saved }
```

Rules that keep checks fair:

- Check the result the user can see or the API can return.
- Do not require the same variable names or message text as `solution/`, unless the prompt names that text.
- Use one `ui:` block for one scenario. A new block starts from a fresh page.
- Use `wait` or `find` when the page updates after a click or submit.
- Use `test:` only when YAML steps cannot express the behavior.

---

## 4. What each check does

### Build and commands

| Check | What it does | Simple example |
|---|---|---|
| `build` | Runs the project build. Default: `npm run build`. | `build: true` |
| `typecheck` | Runs TypeScript checks. Default: `npx tsc --noEmit -p tsconfig.json`. | `typecheck: true` |
| `compile` | Runs build and typecheck together. | `compile: true` |
| `test` | Runs a test command. Default: `npm test`. | `test: { command: "npm test -- tests/ui.test.jsx" }` |
| `browser` | Runs browser steps in Playwright, or runs a browser test command. | `browser: { entry: src/App.jsx, steps: [...] }` |
| `command` | Runs any shell command. | `command: { run: "npm run lint", label: lint }` |

```yaml
- build: true
- build:
    command: "npm run build"
    timeoutMs: 180000

- typecheck: true

- compile: true
- compile:
    build: false
    typecheck: true

- test:
    command: "node --test tests/api.test.js"
    timeoutMs: 60000

- command:
    run: "npm run lint"
    exitCode: 0
    stdoutContains: "0 errors"
    label: lint
```

`browser:` can run the same steps as `ui:`. Use `entry` for a component, or `path` after `start:` for a running page.

```yaml
- browser:
    entry: src/App.jsx
    steps:
      - type: { label: Note, value: "Buy milk" }
      - click: { role: button, name: Save }
      - find: { role: listitem, hasText: "Buy milk" }

- start:
    command: node src/index.js
- browser:
    path: /
    steps:
      - click: { role: button, name: Add }
      - find: { text: Saved }
```

A `command:` browser check still runs that command. The project must already have that browser tool installed.

### Files

| Check | What it does |
|---|---|
| `exists` | The path exists. |
| `notExists` | The path does not exist. |
| `contains` | The file contains this text. |
| `notContains` | The file does not contain this text. |
| `containsAny` | At least one listed file contains this text. |
| `fileMatch` | The file matches one or more patterns. |
| `dirHasFiles` | The folder has at least this many files. |
| `ast` | The file parses, and may import or export a named thing. |

```yaml
- exists: { file: src/App.jsx }
- notExists: { file: .env }
- contains:
    file: src/App.jsx
    text: 'data-testid="save-button"'
- containsAny:
    files: [src/App.jsx, app/page.jsx]
    text: Save
- fileMatch:
    file: src/index.ts
    patterns: ["export function greet"]
    mode: all
- dirHasFiles:
    path: app
    minimum: 2
- ast:
    file: src/App.jsx
    assertions:
      - syntaxValid: true
      - hasImport: react
      - hasExport: default
```

Use `contains` for a marker the prompt requires, such as a `data-testid`. Do not use it to force one coding style.

### Packages

`package_deps` checks that `package.json` declares the packages the task needs.

```yaml
- package_deps: [zod, express]

- package_deps:
    packages:
      - antd
      - name: react
        min: "18.0.0"
        installed: true
```

| Field | Meaning |
|---|---|
| `name` | Package name |
| `min` | Version must be at least this |
| `max` | Version must be at most this |
| `equals` | Version must match this |
| `installed` | The package must also exist in `node_modules` |

### Workspace

| Check | What it does |
|---|---|
| `workspace_changed: true` | At least one file must change. |
| `workspace_changed: false` | No file may change. |
| `workspace_unchanged: true` | Same as `workspace_changed: false`. |

On a multi-step case, set `expectWorkspaceChanged: false` on a step when the prompt only changes git index state and should not auto-inject `workspace_changed`.

```yaml
agent:
  mode: agent
checks:
  - workspace_changed: false
  - build: true
```

### UI

| Check | What it does |
|---|---|
| `ui` | Opens a page or component and runs steps such as click, type, and expect. |
| `testid` | Opens the entry and checks that each test id is present on first render. |
| `accessibility` | Runs axe-core and fails on serious accessibility problems. |
| `layout` | Opens the page at given screen sizes and checks for sideways overflow. |
| `visual` | Takes a screenshot. If a baseline image is given, compares the two. |

### Backend

| Check | What it does |
|---|---|
| `http` | Sends HTTP requests and checks the response. |
| `start` | Starts a server and waits until it is ready. |
| `stop` | Stops the suite server. |
| `pretest` | Runs a setup command before later checks. |
| `posttest` | Runs a cleanup command after later checks. |
| `sqlite_query` | Runs a SQL query and checks a value. |
| `database` | Same database check as `sqlite_query`. |
| `workflow` | Checks a GitHub Actions file for jobs and triggers. |
| `security` | Scans source files for committed secrets. |

---

## 5. How to find UI elements

Every UI step needs a target. You can find an element in four ways.

| Finder | Use it when | Example |
|---|---|---|
| `testId` | The prompt requires a `data-testid`. | `testId: save-button` |
| `role` | The element has an accessible role, such as button or dialog. | `role: button, name: Save` |
| `label` | The field has a visible label. | `label: Email` |
| `text` | You want the visible text. | `text: Saved` |

`name`, `text`, and `label` can be a regular expression written as `/pattern/flags`.

```yaml
- click: { role: button, name: "/save/i" }
```

### With a test id

Use this when the prompt says the element must have that `data-testid`.

The component:

```jsx
<button data-testid="save-button">Save</button>
```

The check:

```yaml
- ui:
    entry: src/App.jsx
    steps:
      - expect: { testId: save-button }
      - click: { testId: save-button }
```

You can also check that required test ids exist on first render:

```yaml
- testid:
    entry: src/App.jsx
    ids: [save-button, save-status]
```

`testid` only checks that the ids are present at the start. Do not use it for an element that appears later, such as a success message after submit.

You can also require the marker in the source, if the prompt names it:

```yaml
- contains:
    file: src/App.jsx
    text: 'data-testid="save-button"'
```

### Without a test id

Use role, label, or text. This checks the interface a person uses.

A button named Save:

```yaml
- click: { role: button, name: Save }
```

A field labeled Email:

```yaml
- type: { label: Email, value: "a@b.com" }
- expect: { label: Email, value: "a@b.com" }
```

Visible text:

```yaml
- find: { text: Saved }
- expect: { text: Saved, hasText: Saved }
```

A dialog:

```yaml
- click: { role: button, name: "/open/i" }
- find: { role: dialog }
- visible: { role: dialog }
```

Prefer role and label when the prompt does not require test ids. Use a test id when the prompt requires one, or when role and label cannot identify the element.

### Extra target options

These can be added to a target:

| Option | Meaning |
|---|---|
| `name` | Accessible name, used with `role` |
| `focused: true` | The element must have focus |
| `visible: true` | The element must be shown |
| `invalid: true` | The field must have `aria-invalid="true"` |
| `hasText` | The visible text must contain this value |
| `value` | The input value must match |
| `count` | How many matches must exist |
| `enabled` / `disabled` | Whether the control can be used |
| `checked` | Whether a checkbox or radio is selected |
| `timeoutMs` | How long `wait` or `find` should wait. Default is 3000. |

---

## 6. UI actions and assertions

Each step does one thing.

### Actions

| Step | What it does | Example |
|---|---|---|
| `click` | Clicks the target | `click: { role: button, name: Save }` |
| `type` | Clears the field, then types `value` | `type: { label: Email, value: "a@b.com" }` |
| `clear` | Clears the field | `clear: { label: Email }` |
| `press` | Presses a key | `press: Escape` |
| `enter` | Presses Enter. Can click a target first. | `enter: { label: Email }` |
| `tab` | Moves focus. Use `shift: true` to go backward. | `tab: true` |
| `focus` | Focuses the target | `focus: { label: Email }` |
| `scroll` | Scrolls the target into view | `scroll: { text: Results }` |
| `wait` | Waits for a time, or until a target appears | `wait: { text: Saved }` |
| `waitNot` | Waits until a target is gone | `waitNot: { text: Loading }` |

```yaml
- type: { label: Age, value: 18 }
- clear: { label: Email }
- press: Escape
- press: { key: Enter }
- enter: true
- tab: true
- tab: { shift: true }
- wait: 200
- wait: { ms: 200 }
- wait: { text: Saved, timeoutMs: 5000 }
```

### Assertions

| Step | What it checks | Example |
|---|---|---|
| `expect` | The target is present now | `expect: { role: button, name: Save }` |
| `find` | Waits until the target is present | `find: { text: Saved }` |
| `exists` | Same as `expect` | `exists: { label: Email }` |
| `check` | Same as `expect` | `check: { role: button, name: Save }` |
| `notNull` | Same as `expect` | `notNull: { label: Email }` |
| `visible` | The target is present and shown | `visible: { text: Saved }` |
| `expectNot` | The target is absent | `expectNot: { text: Saved }` |

```yaml
- expect: { label: Email, value: "a@b.com" }
- expect: { text: Saved, hasText: Saved }
- expect: { role: alert, count: 2 }
- expect: { role: button, name: Save, enabled: true }
- expect: { label: Remember, checked: true }
- find: { label: Email, invalid: true }
- expectNot: { text: Saved }
```

### Engines

`ui:` uses `jsdom` by default. That is fast and fits component behavior.

Use `engine: playwright` when the check should run in Chromium.

```yaml
- ui:
    engine: playwright
    entry: src/App.jsx
    viewport: { width: 1280, height: 800 }
    steps:
      - type: { label: Email, value: "a@b.com" }
      - click: { role: button, name: Submit }
      - find: { text: Saved }
```

On a failed Playwright UI check, Mitii Bench saves a screenshot, the page HTML, console errors, and the failed step under `__bench__/artifacts/`.

---

## 7. Ways to test

| What you want to know | Use this |
|---|---|
| The project builds | `build` |
| TypeScript is valid | `typecheck` |
| A required file exists | `exists` |
| A prompt-required marker is in the source | `contains` |
| A required package is declared | `package_deps` |
| A button, form, or dialog behaves correctly | `ui` |
| Required test ids exist at the start | `testid` |
| The page works without test ids | `ui` with `role`, `label`, or `text` |
| A result appears after an action | `ui` with `find` or `wait` |
| A form rejects bad input | `ui` with `invalid: true` or an error message |
| The page has serious accessibility problems | `accessibility` |
| The page overflows on a small screen | `layout` |
| The page looks like a baseline image | `visual` |
| An API returns the right status and body | `http` |
| Several API checks need one running server | `start`, then `http` or `test`, then `stop` |
| A database value is correct | `sqlite_query` |
| A source file has valid syntax | `ast` |
| Secrets were committed | `security` |
| Behavior YAML cannot express | `test` with a hidden file in `tests/` |

### Frontend

Use `ui:` for clicks, typing, and visible results.

Use `testid:` only for ids that must exist on first render.

Use `engine: playwright` for real browser behavior.

Use `accessibility:`, `layout:`, or `visual:` only when the prompt asks for that quality.

### Backend

Start the server once, then send requests.

```yaml
checks:
  - build: true
  - start:
      command: "node src/index.js"
      ready:
        path: /health
        status: 200
      timeoutMs: 15000
  - http:
      requests:
        - method: GET
          path: /health
          expect:
            status: 200
            bodyContains: ok
  - stop: true
```

While the server is running, later commands can use `{port}`, `{baseUrl}`, and `{sidecarPort}`.

A single `http:` check can also start its own server:

```yaml
- http:
    start:
      command: "node src/index.js"
    request:
      path: /health
    expect:
      status: 200
```

### TypeScript

```yaml
checks:
  - build: true
  - typecheck: true
```

Or:

```yaml
checks:
  - compile: true
```

---

## 8. Sample cases

### Form with test ids

Use this style when the prompt requires the test ids.

```yaml
checks:
  - build: true
  - contains:
      file: src/App.jsx
      text: 'data-testid="signup-form"'
  - ui:
      entry: src/App.jsx
      steps:
        - expect: { testId: signup-form }
        - expectNot: { testId: form-status }
        - type: { testId: email, value: "a@b.com" }
        - click: { testId: submit }
        - find: { testId: form-status }
        - visible: { testId: form-status }
```

### Form without test ids

Use this style when the prompt does not require test ids.

```yaml
checks:
  - build: true
  - ui:
      entry: src/App.jsx
      steps:
        - expect: { label: Email }
        - expect: { role: button, name: Submit }
        - type: { label: Email, value: "a@b.com" }
        - type: { label: Age, value: 18 }
        - click: { role: button, name: Submit }
        - find: { text: Saved }
        - visible: { text: Saved }
```

### Invalid form submit

```yaml
- ui:
    entry: src/App.jsx
    steps:
      - click: { role: button, name: Submit }
      - find: { label: Email, invalid: true }
      - expectNot: { text: Saved }
```

### Dialog

```yaml
- ui:
    entry: src/App.jsx
    steps:
      - click: { role: button, name: "/open/i" }
      - find: { role: dialog }
      - visible: { role: dialog }
      - press: Escape
      - waitNot: { role: dialog }
```

### Accessibility, layout, and screenshot

```yaml
- accessibility:
    entry: src/App.jsx
    standard: wcag21aa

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

- visual:
    entry: src/App.jsx
    baseline: tests/baselines/home.png
    maxDiffRatio: 0.01
```

Put visual baselines in `tests/` so they are copied in only at check time.

### Secret scan

```yaml
- security:
    scanSecrets: true
    paths: [src]
```

### Hidden test file

Use this when the behavior needs custom test code.

```yaml
- test:
    command: "npm test -- tests/ui.test.jsx"
    timeoutMs: 60000
```

The file `tests/ui.test.jsx` lives in the case folder. The agent does not see it while working.

---

## 9. Results

A dry-run report looks like this:

```text
PASS frontend-signup [react-js] (dry-run)
  ✓ agent_exit: dry-run
  ✓ workspace_changed: src/App.jsx
  ✓ build: npm run build -> exit 0 in 4200ms
  ✓ ui: npm test -- __bench__/declarative-ui.test.jsx -> exit 0 in 1100ms
```

The case passes only when every line passes.

Each check result also has a `status`:

| Status | Meaning |
|---|---|
| `pass` | The check passed |
| `fail` | The check ran and did not match |
| `timeout` | The check ran out of time |
| `error` | The check itself could not run |
| `flaky` | The first run failed and a later retry passed |

Retries are off by default. The score uses the first run.

---

## 10. Seed files and hidden tests

```text
starter → seed/ → agent or solution/ → tests/
```

| Folder | Who can see it | When it is copied |
|---|---|---|
| `seed/` | The agent | Before the agent starts, and before dry-run applies `solution/` |
| `solution/` | Nobody during the agent run | Dry-run only |
| `tests/` | Nobody during the agent run | Check time only |

Use `seed/` for a starting bug or partial file. Keep it small.

Use `tests/` for hidden checks that YAML cannot express.

---

An HTTP check can save a value and use it in the next request:

```yaml
- http:
    requests:
      - method: POST
        path: /notes
        json: { title: "Ship it" }
        expect: { status: 201 }
        save: { noteId: id }
      - method: GET
        path: /notes/{noteId}
        expect: { status: 200 }
```

A database check can compare one value or count rows:

```yaml
- database:
    dbPath: db.sqlite
    sql: SELECT title FROM todos
    column: title
    equals: "Buy milk"

- database:
    dbPath: db.sqlite
    sql: SELECT id FROM todos
    count: 1
```

## 11. Adding a new check type

Each check is a class in its own file. A new library integration should follow the same shape.

1. Add the YAML shape in `packages/schema/src/task.js`.
2. Add a file under `packages/checks/src/builtins/`.
3. Extend `Check` and implement `tryCompile` and, when needed, `verify`.
4. Register the built-in in `packages/checks/src/builtins/index.js`.
5. For a library added later, call `registerCheckClass(MyLibCheck)` before checks are compiled.
6. Document it here.
7. Add a test under `packages/checks/test/`.

```js
import { Check, registerCheckClass } from "@mitii-bench/checks";

export class MyLibCheck extends Check {
  yamlKey = "mylib";
  type = "mylib";

  tryCompile(item) {
    if (!item.mylib) return null;
    return { type: this.type, ...item.mylib };
  }

  async verify(check, context) {
    return { passed: true, details: "ok" };
  }
}

registerCheckClass(MyLibCheck);
```

New check types are optional. Existing cases keep working.

---

## Quick commands

```bash
pnpm case:validate
pnpm case:dry-run <case-id>
pnpm --filter @mitii-bench/checks test
```
