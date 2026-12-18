#!/usr/bin/env node
/**
 * Aggregate per-case JSON reports produced by a mitii-bench run into a
 * gh-pages-ready JSON archive:
 *   <out>/catalog.json       — latest active case catalog
 *   <out>/runs/index.json    — newest-first list of all run summaries
 *   <out>/runs/<runId>.json  — full per-case results for this run
 *
 * Prints a concise Markdown summary to stdout (suitable for $GITHUB_STEP_SUMMARY).
 */
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";

const MAX_DETAIL_LEN = 2000;

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith("--")) continue;
    const key = arg.slice(2);
    const next = argv[i + 1];
    if (next !== undefined && !next.startsWith("--")) {
      out[key] = next;
      i++;
    } else {
      out[key] = "true";
    }
  }
  return out;
}

function truncate(value, max = MAX_DETAIL_LEN) {
  if (typeof value !== "string" || value.length <= max) return value;
  return `${value.slice(0, max)}\n… (truncated ${value.length - max} chars)`;
}

function readJson(filePath, fallback = null) {
  if (!existsSync(filePath)) return fallback;
  return JSON.parse(readFileSync(filePath, "utf8"));
}

function loadLatestCaseReports(reportsRoot) {
  const runsDir = join(reportsRoot, "runs");
  const latestById = new Map();
  if (!existsSync(runsDir)) return latestById;

  for (const runEntry of readdirSync(runsDir)) {
    const casesDir = join(runsDir, runEntry, "cases");
    if (!existsSync(casesDir) || !statSync(casesDir).isDirectory()) continue;
    for (const file of readdirSync(casesDir)) {
      if (!file.endsWith(".json")) continue;
      const fullPath = join(casesDir, file);
      const mtimeMs = statSync(fullPath).mtimeMs;
      let data;
      try {
        data = JSON.parse(readFileSync(fullPath, "utf8"));
      } catch {
        continue;
      }
      const id = data?.id;
      if (!id) continue;
      const prev = latestById.get(id);
      if (!prev || mtimeMs >= prev.mtimeMs) {
        latestById.set(id, { mtimeMs, data });
      }
    }
  }
  return latestById;
}

function sanitizeChecks(checks) {
  if (!Array.isArray(checks)) return [];
  return checks.map((c) => ({
    type: c.type ?? null,
    label: c.label ?? c.type ?? "check",
    passed: Boolean(c.passed),
    status: c.status ?? (c.passed ? "passed" : "failed"),
    durationMs: typeof c.durationMs === "number" ? c.durationMs : null,
    details: truncate(c.details ?? null),
  }));
}

function sanitizeAgent(agent) {
  if (!agent || typeof agent !== "object") return null;
  return {
    exitCode: agent.exitCode ?? null,
    durationMs: typeof agent.durationMs === "number" ? agent.durationMs : null,
    timedOut: Boolean(agent.timedOut),
    skipped: Boolean(agent.skipped),
    model: agent.model ?? null,
    inputTokens: typeof agent.inputTokens === "number" ? agent.inputTokens : null,
    outputTokens: typeof agent.outputTokens === "number" ? agent.outputTokens : null,
    totalTokens: typeof agent.totalTokens === "number" ? agent.totalTokens : null,
    modelCalls: typeof agent.modelCalls === "number" ? agent.modelCalls : null,
    toolCalls: typeof agent.toolCalls === "number" ? agent.toolCalls : null,
  };
}

export function collectBenchRun(options) {
  const {
    repoRoot,
    outDir,
    runId,
    timestamp = new Date().toISOString(),
    mode = "agent",
    mitiiVersion = null,
    model = null,
    provider = null,
    benchSha = null,
    benchRef = null,
    workflowUrl = null,
    note = null,
    tag = null,
    caseIds = null,
    elapsedSec = null,
  } = options;

  const catalogFile = join(repoRoot, ".generated", "catalog", "catalog.json");
  const catalog = readJson(catalogFile);
  if (!catalog || !Array.isArray(catalog.tasks)) {
    throw new Error(`Missing or invalid catalog at ${catalogFile}. Run \`pnpm case:validate\` first.`);
  }

  const catalogById = new Map(catalog.tasks.map((t) => [t.id, t]));
  const selectedIds =
    Array.isArray(caseIds) && caseIds.length > 0
      ? caseIds
      : catalog.tasks.map((t) => t.id);

  const reportsById = loadLatestCaseReports(join(repoRoot, "reports"));
  const results = [];
  let passed = 0;
  let failed = 0;
  let totalTokens = 0;
  let hasTokens = false;
  let sumDurationMs = 0;

  for (const id of selectedIds) {
    const meta = catalogById.get(id) ?? {};
    const entry = reportsById.get(id)?.data ?? null;

    if (!entry) {
      failed += 1;
      results.push({
        id,
        title: meta.title ?? id,
        category: meta.category ?? null,
        family: meta.family ?? null,
        starter: meta.starter ?? null,
        difficulty: meta.difficulty ?? null,
        tags: meta.tags ?? [],
        passed: false,
        mode,
        durationMs: null,
        agent: null,
        checks: [],
        error: "No report generated (runner failed before writing report)",
      });
      continue;
    }

    const ok = Boolean(entry.passed);
    if (ok) passed += 1;
    else failed += 1;

    const agent = sanitizeAgent(entry.agent);
    const checks = sanitizeChecks(entry.checks);
    const checkDuration = checks.reduce((acc, c) => acc + (c.durationMs ?? 0), 0);
    const durationMs = agent?.durationMs ?? (checkDuration || null);
    if (typeof durationMs === "number") sumDurationMs += durationMs;
    if (typeof agent?.totalTokens === "number") {
      totalTokens += agent.totalTokens;
      hasTokens = true;
    }

    results.push({
      id,
      title: meta.title ?? id,
      category: meta.category ?? null,
      family: meta.family ?? null,
      starter: entry.starter ?? meta.starter ?? null,
      difficulty: meta.difficulty ?? null,
      tags: meta.tags ?? [],
      passed: ok,
      mode: entry.mode ?? mode,
      durationMs,
      agent,
      checks,
      error: null,
    });
  }

  const total = results.length;
  const passRate = total > 0 ? Math.round((passed / total) * 1000) / 10 : 0;
  const durationMs =
    typeof elapsedSec === "number" && Number.isFinite(elapsedSec)
      ? Math.round(elapsedSec * 1000)
      : sumDurationMs;

  const summary = {
    runId,
    timestamp,
    mode,
    mitiiVersion: mitiiVersion || null,
    model: model || null,
    provider: provider || null,
    benchVersion: catalog.version ?? null,
    benchSha: benchSha ? benchSha.slice(0, 12) : null,
    benchRef: benchRef || null,
    tag: tag || null,
    note: note || null,
    workflowUrl: workflowUrl || null,
    passed,
    failed,
    total,
    passRate,
    durationMs,
    totalTokens: hasTokens ? totalTokens : null,
  };

  const fullRun = {
    schemaVersion: 1,
    ...summary,
    cases: results,
  };

  const runsDir = join(outDir, "runs");
  mkdirSync(runsDir, { recursive: true });

  writeFileSync(join(runsDir, `${runId}.json`), `${JSON.stringify(fullRun, null, 2)}\n`);

  const indexPath = join(runsDir, "index.json");
  const existingIndex = readJson(indexPath, { schemaVersion: 1, runs: [] });
  const prevRuns = Array.isArray(existingIndex?.runs) ? existingIndex.runs : [];
  const nextRuns = [summary, ...prevRuns.filter((r) => r && r.runId !== runId)];
  writeFileSync(
    indexPath,
    `${JSON.stringify({ schemaVersion: 1, updatedAt: timestamp, runs: nextRuns }, null, 2)}\n`,
  );

  const publicCatalog = {
    schemaVersion: catalog.schemaVersion ?? 4,
    version: catalog.version ?? null,
    generatedAt: timestamp,
    count: catalog.tasks.length,
    tasks: catalog.tasks,
  };
  writeFileSync(join(outDir, "catalog.json"), `${JSON.stringify(publicCatalog, null, 2)}\n`);

  return { summary, fullRun, totalRuns: nextRuns.length };
}

function formatDuration(ms) {
  if (typeof ms !== "number" || !Number.isFinite(ms)) return "—";
  const sec = Math.round(ms / 1000);
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}m ${s}s`;
}

function renderMarkdown(summary, cases) {
  const lines = [
    `## Mitii Bench Run: \`${summary.runId}\``,
    "",
    `- **Score:** **${summary.passed}/${summary.total}** (${summary.passRate}%)`,
    `- **Mode:** \`${summary.mode}\``,
    summary.mitiiVersion ? `- **Mitii:** \`${summary.mitiiVersion}\`` : null,
    summary.model ? `- **Model:** \`${summary.model}\`` : null,
    summary.note ? `- **Note:** ${summary.note}` : null,
    `- **Duration:** ${formatDuration(summary.durationMs)}`,
    summary.totalTokens != null ? `- **Tokens:** ${summary.totalTokens.toLocaleString("en-US")}` : null,
    "",
    "| Case | Starter | Result | Checks | Duration |",
    "| --- | --- | --- | --- | --- |",
  ].filter((l) => l !== null);

  for (const c of cases) {
    const passedChecks = c.checks.filter((x) => x.passed).length;
    const checksText = c.error ? "error" : `${passedChecks}/${c.checks.length}`;
    lines.push(
      `| \`${c.id}\` | \`${c.starter ?? "—"}\` | **${c.passed ? "PASS" : "FAIL"}** | ${checksText} | ${formatDuration(c.durationMs)} |`,
    );
  }
  return `${lines.join("\n")}\n`;
}

const isCli =
  process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname);

if (isCli) {
  const args = parseArgs(process.argv.slice(2));
  if (!args.out || !args["run-id"]) {
    console.error("Usage: collect-bench-run.mjs --out <dir> --run-id <id> [options]");
    process.exit(1);
  }
  const caseIds = args["cases-file"]
    ? readFileSync(args["cases-file"], "utf8")
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean)
    : null;
  const elapsedSec = args["elapsed-sec"] ? Number(args["elapsed-sec"]) : null;

  const { summary, fullRun } = collectBenchRun({
    repoRoot: resolve(args.root ?? process.cwd()),
    outDir: resolve(args.out),
    runId: args["run-id"],
    mode: args.mode ?? "agent",
    mitiiVersion: args["mitii-version"] ?? "",
    model: args.model ?? "",
    provider: args.provider ?? "",
    benchSha: args["bench-sha"] ?? "",
    benchRef: args["bench-ref"] ?? "",
    workflowUrl: args["workflow-url"] ?? "",
    note: args.note ?? "",
    tag: args.tag ?? "",
    caseIds,
    elapsedSec,
  });

  process.stdout.write(renderMarkdown(summary, fullRun.cases));
}
