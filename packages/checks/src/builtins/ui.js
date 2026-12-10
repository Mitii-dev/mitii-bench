import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join, posix } from "node:path";
import { runProcess } from "../shared/process.js";
import { formatCommandCheckDetails, result } from "../shared/result.js";

const BENCH_DIR = "__bench__";
const TEST_FILE = "declarative-ui.test.jsx";

/**
 * Declarative RTL UI check: write a generated vitest file and run it in the workspace.
 */
export async function runUiCheck(check, workspace) {
  const entry = check.entry;
  if (!entry) return result(false, "ui check requires entry");
  const steps = check.steps ?? [];
  if (steps.length === 0) return result(false, "ui check requires steps");

  const benchDir = join(workspace, BENCH_DIR);
  const testPath = join(benchDir, TEST_FILE);
  mkdirSync(benchDir, { recursive: true });
  writeFileSync(testPath, generateUiTestSource(entry, steps), "utf8");

  const command = `npm test -- ${BENCH_DIR}/${TEST_FILE}`;
  try {
    const execution = await runProcess({
      command,
      cwd: workspace,
      timeoutMs: check.timeoutMs ?? 60000,
      shell: true,
      env: { CI: "1", NEXT_TELEMETRY_DISABLED: "1" },
    });
    const passed = execution.exitCode === 0;
    let details = formatCommandCheckDetails(command, execution);
    let artifacts;
    if (!passed) {
      artifacts = writeUiArtifacts(workspace, {
        engine: "jsdom",
        entry,
        steps,
        output: details,
      });
      details += `\nartifacts: ${artifacts}`;
    }
    return result(passed, details, {
      timedOut: Boolean(execution.timedOut),
      durationMs: execution.durationMs,
      engine: "jsdom",
      artifacts,
    });
  } finally {
    try {
      rmSync(testPath, { force: true });
    } catch {
      // best-effort cleanup
    }
  }
}

function writeUiArtifacts(workspace, payload) {
  const dir = join(workspace, BENCH_DIR, "artifacts", `ui-${Date.now()}`);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "failure.json"), JSON.stringify(payload, null, 2).slice(0, 20000), "utf8");
  if (payload.output) {
    writeFileSync(join(dir, "output.txt"), String(payload.output).slice(0, 20000), "utf8");
  }
  return dir;
}

function generateUiTestSource(entry, steps) {
  const importPath = toRelativeImport(entry);
  const stepsJson = JSON.stringify(steps, null, 2);
  return `import { describe, it, expect, afterEach, beforeEach } from "vitest";
import { render, screen, cleanup, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as EntryModule from ${JSON.stringify(importPath)};
const Entry = EntryModule.default ?? EntryModule.App;

const STEPS = ${stepsJson};

function resolveName(name) {
  if (typeof name !== "string") return name;
  const match = name.match(/^\\/(.+)\\/([gimsuy]*)$/);
  return match ? new RegExp(match[1], match[2]) : name;
}

function isVisible(el) {
  if (!el) return false;
  if (el.hasAttribute("hidden")) return false;
  if (el.getAttribute("aria-hidden") === "true") return false;
  const style = window.getComputedStyle(el);
  if (style.display === "none" || style.visibility === "hidden") return false;
  return true;
}

function isInvalid(el) {
  if (!el) return false;
  if (el.getAttribute("aria-invalid") === "true") return true;
  return Boolean(el.querySelector && el.querySelector('[aria-invalid="true"]'));
}

function readValue(el) {
  if (el && "value" in el) return String(el.value);
  const inner = el?.querySelector?.("input, textarea, select");
  return inner ? String(inner.value) : "";
}

function isDisabled(el) {
  if (!el) return false;
  if (el.disabled) return true;
  if (el.getAttribute("aria-disabled") === "true") return true;
  const inner = el.querySelector?.("input, textarea, select, button");
  return Boolean(inner && (inner.disabled || inner.getAttribute("aria-disabled") === "true"));
}

function isChecked(el) {
  if (!el) return false;
  if (el.checked) return true;
  if (el.getAttribute("aria-checked") === "true") return true;
  return Boolean(el.querySelector?.("input:checked, [aria-checked='true']"));
}

function textMatches(el, expected) {
  const actual = String(el?.textContent ?? "");
  const raw = String(expected);
  const match = raw.match(/^\\/(.+)\\/([gimsuy]*)$/);
  if (match) return new RegExp(match[1], match[2]).test(actual);
  return actual.includes(raw);
}

function matchesState(el, target) {
  if (target.invalid === true && !isInvalid(el)) return false;
  if (target.invalid === false && isInvalid(el)) return false;
  if (target.visible === true && !isVisible(el)) return false;
  if (target.visible === false && isVisible(el)) return false;
  if (target.hasText !== undefined && !textMatches(el, target.hasText)) return false;
  if (target.value !== undefined && readValue(el) !== String(target.value)) return false;
  if (target.enabled === true && isDisabled(el)) return false;
  if (target.disabled === true && !isDisabled(el)) return false;
  if (target.disabled === false && isDisabled(el)) return false;
  if (target.checked === true && !isChecked(el)) return false;
  if (target.checked === false && isChecked(el)) return false;
  return true;
}

function matching(target) {
  return allByTarget(target).filter((el) => matchesState(el, target));
}

function allByTarget(target) {
  if (target.testId) return screen.queryAllByTestId(target.testId);
  if (target.role) {
    return screen.queryAllByRole(target.role, target.name ? { name: resolveName(target.name) } : undefined);
  }
  if (target.label) return screen.queryAllByLabelText(resolveName(target.label));
  if (target.text) return screen.queryAllByText(resolveName(target.text));
  throw new Error("ui target needs testId, role, text, or label");
}

function getTarget(target) {
  if (target.testId) return screen.getByTestId(target.testId);
  if (target.role) {
    return screen.getByRole(target.role, target.name ? { name: resolveName(target.name) } : undefined);
  }
  if (target.label) return screen.getByLabelText(resolveName(target.label));
  if (target.text) return screen.getByText(resolveName(target.text));
  throw new Error("ui target needs testId, role, text, or label");
}

function firstTarget(target) {
  const matches = matching(target);
  if (target.count !== undefined) {
    expect(matches.length).toBe(target.count);
    return matches[0] ?? null;
  }
  if (matches.length === 0) return getTarget(target);
  return matches[0];
}

function queryTarget(target) {
  return matching(target)[0] ?? null;
}

async function findTarget(target) {
  const timeout = target.timeoutMs ?? 3000;
  return waitFor(() => {
    const matches = matching(target);
    if (target.count !== undefined) {
      expect(matches.length).toBe(target.count);
      return matches[0] ?? null;
    }
    if (matches.length === 0) {
      throw new Error("Unable to find target " + JSON.stringify(target));
    }
    return matches[0];
  }, { timeout });
}

function assertTarget(el, target) {
  if (target.count !== undefined) {
    expect(matching(target).length).toBe(target.count);
    if (target.count === 0) return;
  }
  expect(el).toBeTruthy();
  if (target.focused) expect(document.activeElement).toBe(el);
  if (target.visible === true) expect(isVisible(el)).toBe(true);
  if (target.visible === false) expect(isVisible(el)).toBe(false);
  if (target.invalid === true) expect(isInvalid(el)).toBe(true);
  if (target.invalid === false) expect(isInvalid(el)).toBe(false);
  if (target.hasText !== undefined) expect(textMatches(el, target.hasText)).toBe(true);
  if (target.value !== undefined) expect(readValue(el)).toBe(String(target.value));
  if (target.enabled === true) expect(isDisabled(el)).toBe(false);
  if (target.disabled === true) expect(isDisabled(el)).toBe(true);
  if (target.disabled === false) expect(isDisabled(el)).toBe(false);
  if (target.checked === true) expect(isChecked(el)).toBe(true);
  if (target.checked === false) expect(isChecked(el)).toBe(false);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

if (typeof Element !== "undefined" && typeof Element.prototype.scrollIntoView !== "function") {
  Element.prototype.scrollIntoView = function () {};
}

describe("declarative ui", () => {
  afterEach(() => cleanup());
  let user;
  beforeEach(() => {
    user = userEvent.setup();
  });

  it("runs yaml steps", async () => {
    render(<Entry />);
    for (const [index, step] of STEPS.entries()) {
      try {
        if (step.click) {
          await user.click(getTarget(step.click));
          continue;
        }
        if (step.type) {
          const { value, ...target } = step.type;
          const el = getTarget(target);
          await user.clear(el);
          await user.type(el, String(value));
          continue;
        }
        if (step.clear) {
          await user.clear(getTarget(step.clear));
          continue;
        }
        if (step.press !== undefined) {
          const key = typeof step.press === "string" ? step.press : step.press.key;
          await user.keyboard("{" + key + "}");
          continue;
        }
        if (step.enter !== undefined) {
          if (step.enter && step.enter !== true) {
            await user.click(getTarget(step.enter));
          }
          await user.keyboard("{Enter}");
          continue;
        }
        if (step.tab) {
          const opts = step.tab === true ? undefined : { shift: Boolean(step.tab.shift) };
          await user.tab(opts);
          continue;
        }
        if (step.focus) {
          const el = getTarget(step.focus);
          el.focus();
          expect(document.activeElement).toBe(el);
          continue;
        }
        if (step.scroll) {
          getTarget(step.scroll).scrollIntoView();
          continue;
        }
        if (step.wait !== undefined) {
          if (typeof step.wait === "number") {
            await sleep(step.wait);
            continue;
          }
          if (step.wait && typeof step.wait === "object" && step.wait.ms !== undefined && !(step.wait.testId || step.wait.role || step.wait.text || step.wait.label)) {
            await sleep(step.wait.ms);
            continue;
          }
          const el = await findTarget(step.wait);
          if (step.wait.visible === true) {
            await waitFor(() => expect(isVisible(el)).toBe(true), { timeout: step.wait.timeoutMs ?? 3000 });
          }
          assertTarget(el, step.wait);
          continue;
        }
        if (step.waitNot) {
          await waitFor(() => {
            expect(queryTarget(step.waitNot)).toBeNull();
          }, { timeout: step.waitNot.timeoutMs ?? 3000 });
          continue;
        }
        if (step.find) {
          const el = await findTarget(step.find);
          assertTarget(el, step.find);
          continue;
        }
        if (step.visible) {
          const el = firstTarget(step.visible);
          expect(isVisible(el)).toBe(true);
          if (step.visible.focused) expect(document.activeElement).toBe(el);
          continue;
        }
        const present = step.expect || step.exists || step.check || step.notNull;
        if (present) {
          assertTarget(firstTarget(present), present);
          continue;
        }
        if (step.expectNot) {
          expect(queryTarget(step.expectNot)).toBeNull();
          continue;
        }
        throw new Error("unknown step shape: " + JSON.stringify(step));
      } catch (error) {
        error.message = "step " + (index + 1) + ": " + error.message;
        throw error;
      }
    }
  });
});
`;
}

function toRelativeImport(entry) {
  const normalized = entry.replace(/\\/g, "/").replace(/^\.\//, "");
  return posix.join("..", normalized);
}

/** @internal exported for unit tests */
export function _testOnly_generateUiTestSource(entry, steps) {
  return generateUiTestSource(entry, steps);
}

/** @internal */
export function _testOnly_toRelativeImport(entry) {
  return toRelativeImport(entry);
}
