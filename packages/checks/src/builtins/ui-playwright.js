import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { writeHarness, cleanupHarness, startVite } from "../shared/mount-entry.js";
import { getSharedBrowser } from "../shared/browser.js";
import { stopChild } from "../shared/process-tree.js";
import { result } from "../shared/result.js";

const BENCH_DIR = "__bench__";

export async function runPlaywrightUiCheck(check, workspace) {
  const entry = check.entry;
  if (!entry) return result(false, "ui check requires entry", { status: "error" });
  const steps = check.steps ?? [];
  if (steps.length === 0) return result(false, "ui check requires steps", { status: "error" });

  const viewport = check.viewport ?? { width: 1280, height: 800 };
  const benchDir = join(workspace, BENCH_DIR);
  mkdirSync(benchDir, { recursive: true });
  writeHarness(workspace, entry);

  let server;
  let context;
  let page;
  const consoleErrors = [];
  const started = Date.now();

  try {
    server = await startVite(workspace);
    const browser = await getSharedBrowser(workspace);
    context = await browser.newContext({ viewport });
    page = await context.newPage();
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (error) => {
      consoleErrors.push(error.message);
    });

    await page.goto(`${server.url}/__bench__/ui-harness.html`, {
      waitUntil: "networkidle",
      timeout: Math.min(check.timeoutMs ?? 60000, 30000),
    });

    await runPlaywrightSteps(page, steps);

    return result(true, `playwright ui passed in ${Date.now() - started}ms`, {
      engine: "playwright",
      durationMs: Date.now() - started,
      viewport,
    });
  } catch (error) {
    const timedOut = /Timeout/i.test(error.message ?? "");
    const artifacts = await writeFailureArtifacts({
      workspace,
      page,
      error,
      steps,
      entry,
      viewport,
      consoleErrors,
    });
    return result(false, `${error.message}\nartifacts: ${artifacts}`, {
      engine: "playwright",
      timedOut,
      status: timedOut ? "timeout" : "fail",
      durationMs: Date.now() - started,
      artifacts,
      viewport,
    });
  } finally {
    try {
      await context?.close();
    } catch {
      // ignore
    }
    stopChild(server?.child);
    cleanupHarness(workspace);
  }
}

function resolveName(name) {
  if (typeof name !== "string") return name;
  const match = name.match(/^\/(.+)\/([gimsuy]*)$/);
  return match ? new RegExp(match[1], match[2]) : name;
}

function locatorFor(page, target) {
  if (target.testId) return page.getByTestId(target.testId);
  if (target.role) {
    return page.getByRole(target.role, target.name ? { name: resolveName(target.name) } : undefined);
  }
  if (target.label) return page.getByLabel(resolveName(target.label));
  if (target.text) return page.getByText(resolveName(target.text));
  throw new Error("ui target needs testId, role, text, or label");
}

async function matchingLocators(page, target) {
  const locator = locatorFor(page, target);
  const count = await locator.count();
  const matched = [];
  for (let i = 0; i < count; i += 1) {
    const item = locator.nth(i);
    if (await matchesState(item, target)) matched.push(item);
  }
  return matched;
}

async function matchesState(item, target) {
  if (target.visible === true && !(await item.isVisible())) return false;
  if (target.visible === false && (await item.isVisible())) return false;
  if (target.invalid === true && !(await isInvalid(item))) return false;
  if (target.invalid === false && (await isInvalid(item))) return false;
  if (target.hasText !== undefined && !(await textMatches(item, target.hasText))) return false;
  if (target.value !== undefined && (await readValue(item)) !== String(target.value)) return false;
  if (target.enabled === true && !(await item.isEnabled())) return false;
  if (target.disabled === true && !(await item.isDisabled())) return false;
  if (target.disabled === false && (await item.isDisabled())) return false;
  if (target.checked === true && !(await item.isChecked())) return false;
  if (target.checked === false && (await item.isChecked())) return false;
  return true;
}

async function isInvalid(item) {
  return item.evaluate((el) => {
    if (el.getAttribute("aria-invalid") === "true") return true;
    return Boolean(el.querySelector?.('[aria-invalid="true"]'));
  });
}

async function readValue(item) {
  try {
    return await item.inputValue();
  } catch {
    return item.evaluate((el) => {
      if ("value" in el) return String(el.value);
      const inner = el.querySelector?.("input, textarea, select");
      return inner ? String(inner.value) : "";
    });
  }
}

async function textMatches(item, expected) {
  const actual = String((await item.textContent()) ?? "");
  const raw = String(expected);
  const match = raw.match(/^\/(.+)\/([gimsuy]*)$/);
  if (match) return new RegExp(match[1], match[2]).test(actual);
  return actual.includes(raw);
}

async function waitForMatch(page, target) {
  const timeout = target.timeoutMs ?? 3000;
  const deadline = Date.now() + timeout;
  let last = [];
  while (Date.now() < deadline) {
    last = await matchingLocators(page, target);
    if (target.count !== undefined) {
      if (last.length === target.count) return last[0] ?? null;
    } else if (last.length > 0) {
      return last[0];
    }
    await page.waitForTimeout(50);
  }
  if (target.count !== undefined) {
    throw new Error(`expected count ${target.count}, found ${last.length}`);
  }
  throw new Error(`Unable to find target ${JSON.stringify(target)}`);
}

async function assertTarget(page, target, item) {
  const matches = await matchingLocators(page, target);
  if (target.count !== undefined && matches.length !== target.count) {
    throw new Error(`expected count ${target.count}, found ${matches.length}`);
  }
  if (target.count === 0) return;
  const el = item ?? matches[0];
  if (!el) throw new Error(`Unable to find target ${JSON.stringify(target)}`);
  if (target.focused) {
    const focused = await el.evaluate((node) => document.activeElement === node);
    if (!focused) throw new Error("expected target to be focused");
  }
  if (target.visible === true && !(await el.isVisible())) throw new Error("expected target to be visible");
  if (target.hasText !== undefined && !(await textMatches(el, target.hasText))) {
    throw new Error(`expected text to include ${target.hasText}`);
  }
  if (target.value !== undefined && (await readValue(el)) !== String(target.value)) {
    throw new Error(`expected value ${target.value}`);
  }
  if (target.enabled === true && !(await el.isEnabled())) throw new Error("expected target to be enabled");
  if (target.disabled === true && !(await el.isDisabled())) throw new Error("expected target to be disabled");
  if (target.checked === true && !(await el.isChecked())) throw new Error("expected target to be checked");
  if (target.checked === false && (await el.isChecked())) throw new Error("expected target to be unchecked");
  if (target.invalid === true && !(await isInvalid(el))) throw new Error("expected target to be invalid");
}

export async function runPlaywrightSteps(page, steps) {
  for (const [index, step] of steps.entries()) {
    try {
      await runStep(page, step);
    } catch (error) {
      error.message = `step ${index + 1}: ${error.message}`;
      throw error;
    }
  }
}

async function runStep(page, step) {
  if (step.click) {
    await locatorFor(page, step.click).first().click();
    return;
  }
  if (step.type) {
    const { value, ...target } = step.type;
    const el = locatorFor(page, target).first();
    await el.fill("");
    await el.fill(String(value));
    return;
  }
  if (step.clear) {
    await locatorFor(page, step.clear).first().fill("");
    return;
  }
  if (step.press !== undefined) {
    const key = typeof step.press === "string" ? step.press : step.press.key;
    await page.keyboard.press(key);
    return;
  }
  if (step.enter !== undefined) {
    if (step.enter && step.enter !== true) {
      await locatorFor(page, step.enter).first().click();
    }
    await page.keyboard.press("Enter");
    return;
  }
  if (step.tab) {
    const shift = step.tab !== true && step.tab.shift;
    await page.keyboard.press(shift ? "Shift+Tab" : "Tab");
    return;
  }
  if (step.focus) {
    const el = locatorFor(page, step.focus).first();
    await el.focus();
    return;
  }
  if (step.scroll) {
    await locatorFor(page, step.scroll).first().scrollIntoViewIfNeeded();
    return;
  }
  if (step.wait !== undefined) {
    if (typeof step.wait === "number") {
      await page.waitForTimeout(step.wait);
      return;
    }
    if (
      step.wait &&
      typeof step.wait === "object" &&
      step.wait.ms !== undefined &&
      !(step.wait.testId || step.wait.role || step.wait.text || step.wait.label)
    ) {
      await page.waitForTimeout(step.wait.ms);
      return;
    }
    const el = await waitForMatch(page, step.wait);
    await assertTarget(page, step.wait, el);
    return;
  }
  if (step.waitNot) {
    const timeout = step.waitNot.timeoutMs ?? 3000;
    const deadline = Date.now() + timeout;
    while (Date.now() < deadline) {
      const matches = await matchingLocators(page, step.waitNot);
      if (matches.length === 0) return;
      await page.waitForTimeout(50);
    }
    throw new Error(`expected target to disappear ${JSON.stringify(step.waitNot)}`);
  }
  if (step.find) {
    const el = await waitForMatch(page, step.find);
    await assertTarget(page, step.find, el);
    return;
  }
  if (step.visible) {
    const el = locatorFor(page, step.visible).first();
    if (!(await el.isVisible())) throw new Error("expected target to be visible");
    await assertTarget(page, { ...step.visible, visible: true }, el);
    return;
  }
  const present = step.expect || step.exists || step.check || step.notNull;
  if (present) {
    await assertTarget(page, present);
    return;
  }
  if (step.expectNot) {
    const matches = await matchingLocators(page, step.expectNot);
    if (matches.length > 0) throw new Error(`expected target to be absent ${JSON.stringify(step.expectNot)}`);
    return;
  }
  throw new Error(`unknown step shape: ${JSON.stringify(step)}`);
}

async function writeFailureArtifacts({ workspace, page, error, steps, entry, viewport, consoleErrors }) {
  const dir = join(workspace, BENCH_DIR, "artifacts", `ui-${Date.now()}`);
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    join(dir, "failure.json"),
    JSON.stringify(
      {
        engine: "playwright",
        entry,
        viewport,
        message: error.message,
        steps,
      },
      null,
      2,
    ).slice(0, 20000),
    "utf8",
  );
  writeFileSync(join(dir, "console.json"), JSON.stringify(consoleErrors.slice(0, 50), null, 2), "utf8");
  if (page) {
    try {
      await page.screenshot({ path: join(dir, "failure.png"), fullPage: true });
    } catch {
      // screenshot is best-effort
    }
    try {
      writeFileSync(join(dir, "dom.html"), (await page.content()).slice(0, 200000), "utf8");
    } catch {
      // DOM snapshot is best-effort
    }
  }
  return dir;
}
