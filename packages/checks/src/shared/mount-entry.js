import { spawn } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join, posix } from "node:path";
import { getSharedBrowser } from "./browser.js";
import { getFreePort } from "./ports.js";
import { stopChild } from "./process-tree.js";

const BENCH_DIR = "__bench__";

export function writeHarness(workspace, entry) {
  const normalized = entry.replace(/\\/g, "/").replace(/^\.\//, "");
  const importPath = posix.join("..", normalized);
  mkdirSync(join(workspace, BENCH_DIR), { recursive: true });
  writeFileSync(
    join(workspace, BENCH_DIR, "ui-harness.html"),
    `<!doctype html>
<html lang="en">
  <head><meta charset="UTF-8" /><title>UI harness</title></head>
  <body>
    <div id="root"></div>
    <script type="module" src="/__bench__/ui-harness.jsx"></script>
  </body>
</html>
`,
    "utf8",
  );
  writeFileSync(
    join(workspace, BENCH_DIR, "ui-harness.jsx"),
    `import React from "react";
import { createRoot } from "react-dom/client";
import * as EntryModule from ${JSON.stringify(importPath)};

const Component = EntryModule.default ?? EntryModule.App ?? EntryModule;
createRoot(document.getElementById("root")).render(<Component />);
`,
    "utf8",
  );
}

export function cleanupHarness(workspace) {
  for (const name of ["ui-harness.html", "ui-harness.jsx"]) {
    try {
      rmSync(join(workspace, BENCH_DIR, name), { force: true });
    } catch {
      // best-effort
    }
  }
}

export async function startVite(workspace) {
  const viteCli = join(workspace, "node_modules", "vite", "bin", "vite.js");
  if (!existsSync(viteCli)) {
    throw new Error("browser checks require Vite in the workspace");
  }
  const port = await getFreePort();
  const child = spawn(
    process.execPath,
    [
      viteCli,
      "--host",
      "127.0.0.1",
      "--port",
      String(port),
      "--strictPort",
    ],
    {
      cwd: workspace,
      stdio: ["ignore", "pipe", "pipe"],
      detached: process.platform !== "win32",
      env: { ...process.env, CI: "1" },
    },
  );
  let spawnError;
  child.once("error", (error) => {
    spawnError = error;
  });
  const url = `http://127.0.0.1:${port}`;
  const deadline = Date.now() + 20000;
  let lastError = "";
  while (Date.now() < deadline) {
    if (spawnError) {
      throw new Error(`Vite failed to start: ${spawnError.message}`);
    }
    if (child.exitCode != null) {
      throw new Error(`Vite exited before it was ready (${child.exitCode})`);
    }
    try {
      const response = await fetch(url);
      if (response.ok || response.status === 404) {
        return { child, url, port };
      }
    } catch (error) {
      lastError = error.message;
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  stopChild(child);
  throw new Error(
    `Vite server did not start${lastError ? `: ${lastError}` : ""}`,
  );
}

export async function openEntryPage(workspace, entry, viewport, timeoutMs = 30000) {
  writeHarness(workspace, entry);
  const server = await startVite(workspace);
  const browser = await getSharedBrowser(workspace);
  const context = await browser.newContext({
    viewport: viewport ?? { width: 1280, height: 800 },
  });
  const page = await context.newPage();
  await page.goto(`${server.url}/__bench__/ui-harness.html`, {
    waitUntil: "networkidle",
    timeout: timeoutMs,
  });
  return {
    page,
    context,
    server,
    async close() {
      try {
        await context.close();
      } catch {
        // ignore
      }
      stopChild(server.child);
      cleanupHarness(workspace);
    },
  };
}
