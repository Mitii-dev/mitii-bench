import { getSharedBrowser } from "../shared/browser.js";
import { result } from "../shared/result.js";
import { runPlaywrightSteps, runPlaywrightUiCheck } from "./ui-playwright.js";

/**
 * Run declarative browser steps against a component entry or a live page.
 */
export async function runBrowserSteps(check, workspace, context = {}) {
  if (check.entry && !check.path && !check.url) {
    return runPlaywrightUiCheck(check, workspace);
  }

  const target = resolveBrowserUrl(check, context);
  if (!target) {
    return result(false, "browser steps require entry, path, or url", { status: "error" });
  }

  const browser = await getSharedBrowser(workspace, check.browserName ?? "chromium");
  const pageContext = await browser.newContext({
    viewport: check.viewport ?? { width: 1280, height: 800 },
  });
  const page = await pageContext.newPage();
  try {
    await page.goto(target, {
      waitUntil: "networkidle",
      timeout: Math.min(check.timeoutMs ?? 60000, 30000),
    });
    await runPlaywrightSteps(page, check.steps ?? []);
    return result(true, `browser steps passed: ${target}`, { engine: "playwright" });
  } catch (error) {
    const timedOut = /Timeout/i.test(error.message ?? "");
    return result(false, error.message, {
      engine: "playwright",
      timedOut,
      status: timedOut ? "timeout" : "fail",
    });
  } finally {
    try {
      await pageContext.close();
    } catch {
      // ignore
    }
  }
}

function resolveBrowserUrl(check, context) {
  if (check.url) {
    if (check.url.startsWith("http://") || check.url.startsWith("https://")) return check.url;
    if (context.suite?.baseUrl) return `${context.suite.baseUrl}${check.url}`;
    return check.url;
  }
  if (check.path) {
    if (!context.suite?.baseUrl) return null;
    const path = check.path.startsWith("/") ? check.path : `/${check.path}`;
    return `${context.suite.baseUrl}${path}`;
  }
  return null;
}
