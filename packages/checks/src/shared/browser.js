const browsers = new Map();

/**
 * One Chromium process per workspace. Callers create a fresh context per scenario.
 */
export async function getSharedBrowser(workspace, browserName = "chromium") {
  const key = `${workspace || "default"}:${browserName}`;
  const existing = browsers.get(key);
  if (existing) return existing;

  const playwright = await import("playwright");
  const launcher = playwright[browserName] ?? playwright.chromium;
  const browser = await launcher.launch({ headless: true });
  browsers.set(key, browser);
  return browser;
}

export async function closeSharedBrowsers() {
  const pending = [...browsers.values()].map(async (browser) => {
    try {
      await browser.close();
    } catch {
      // already closed
    }
  });
  browsers.clear();
  await Promise.all(pending);
}
