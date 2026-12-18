#!/usr/bin/env node
/**
 * Two-stage failure triage + standardized test case summary for mitii-bench.
 *
 *   Stage 1 (deterministic, no LLM):
 *     - dry-run failed                              -> test_case_issue
 *     - missing report / timeout / 0 model calls /
 *       REPL banner / only .mitii/* changed /
 *       auth or HTTP 4xx-5xx / network errors       -> infra_or_cli_issue
 *     - build check failed                          -> mitii_issue
 *
 *   Stage 2 (LLM judge via recipes/triage-failure.md):
 *     - Only runs when Stage 1 returns null (dry-run passed, agent ran & built,
 *       and a test/browser/ui/http/etc. check failed).
 *     - Single OpenAI-compatible chat/completions call with temperature: 0.
 *
 * Usage:
 *   node scripts/triage-failure.mjs \
 *     --reports <dir> --recipe recipes/triage-failure.md \
 *     --cases-file <ids.txt> --failed-file <ids.txt> \
 *     --out-json triage.json --out-md triage.md
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const VALID_VERDICTS = new Set(["test_case_issue", "mitii_issue", "infra_or_cli_issue", "unclear"]);
const VALID_CONFIDENCE = new Set(["high", "medium", "low"]);
const SKIP_DIRS = new Set(["node_modules", "tests", "solution", "seed"]);
const RECIPE_VERSION = "v1";

const INFRA_LOG_RE =
  /(?:HTTP\s*(?:401|403|429|500|502|503|504)\b|ECONNREFUSED|ETIMEDOUT|ENOTFOUND|EAI_AGAIN|socket hang up|Missing MITII_API_KEY|Unauthorized|rate limit exceeded|fetch failed)/i;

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

function truncateHead(text, max) {
  if (!text || text.length <= max) return text ?? "";
  return `${text.slice(0, max)}\n… (truncated ${text.length - max} chars)`;
}

function truncateTail(text, max) {
  if (!text || text.length <= max) return text ?? "";
  return `… (truncated ${text.length - max} earlier chars)\n${text.slice(-max)}`;
}

function readText(filePath) {
  if (!existsSync(filePath)) return "";
  try {
    return readFileSync(filePath, "utf8");
  } catch {
    return "";
  }
}

function stripAnsi(text) {
  return String(text ?? "").replace(/\x1b\[[0-9;]*m/g, "");
}

function loadReportsByMode(reportsRoot) {
  const runsDir = join(reportsRoot, "runs");
  const dryById = new Map();
  const agentById = new Map();
  if (!existsSync(runsDir)) return { dryById, agentById };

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
      const target = data.mode === "dry-run" ? dryById : agentById;
      const prev = target.get(id);
      if (!prev || mtimeMs >= prev.mtimeMs) {
        target.set(id, { mtimeMs, data });
      }
    }
  }
  return { dryById, agentById };
}

function findCaseDirsById(repoRoot) {
  const casesRoot = join(repoRoot, "cases");
  const map = new Map();
  const idRe = /^\s*id\s*:\s*(?:"([^"]+)"|'([^']+)'|([^\s#]+))/m;

  function walk(dir, isRoot) {
    if (!existsSync(dir)) return;
    const taskFile = join(dir, "task.yaml");
    if (existsSync(taskFile)) {
      const m = readText(taskFile).match(idRe);
      const id = (m?.[1] ?? m?.[2] ?? m?.[3] ?? "").trim();
      if (id) map.set(id, dir);
      return;
    }
    for (const entry of readdirSync(dir)) {
      if ((isRoot && entry === "legacy") || SKIP_DIRS.has(entry)) continue;
      const abs = join(dir, entry);
      if (statSync(abs).isDirectory()) walk(abs, false);
    }
  }
  walk(casesRoot, true);
  return map;
}

function collectFiles(dir, maxFiles = 4, maxCharsPerFile = 2500) {
  if (!existsSync(dir)) return [];
  const out = [];
  function walk(current, prefix) {
    if (out.length >= maxFiles) return;
    for (const entry of readdirSync(current).sort()) {
      if (out.length >= maxFiles) return;
      if (entry === "node_modules" || entry.startsWith(".")) continue;
      const abs = join(current, entry);
      const rel = prefix ? `${prefix}/${entry}` : entry;
      const st = statSync(abs);
      if (st.isDirectory()) {
        walk(abs, rel);
      } else if (st.size <= 100_000) {
        out.push({ path: rel, content: truncateHead(readText(abs), maxCharsPerFile) });
      }
    }
  }
  walk(dir, "");
  return out;
}

function isOnlyMitiiFilesChanged(checks) {
  const wc = (checks ?? []).find((c) => c.type === "workspace_changed");
  if (!wc || !wc.passed || !wc.details) return false;
  const files = String(wc.details)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (files.length === 0) return false;
  return files.every((f) => f === ".mitii" || f.startsWith(".mitii/"));
}

function ruleResult(verdict, confidence, reason, evidence, suggested_fix) {
  return { stage: "deterministic", verdict, confidence, reason, evidence, suggested_fix };
}

/**
 * Stage 1: Deterministic triage rules (no LLM).
 * Returns a triage object when confident, or null to escalate to Stage 2.
 */
export function classifyDeterministic({ dryReport, agentReport, dryLog = "", agentLog = "" }) {
  const cleanAgentLog = stripAnsi(agentLog);
  const cleanDryLog = stripAnsi(dryLog);

  if (dryReport && dryReport.passed === false) {
    const failedChecks = (dryReport.checks ?? [])
      .filter((c) => !c.passed)
      .map((c) => `${c.label ?? c.type}: ${truncateHead(stripAnsi(c.details ?? "failed"), 240)}`);
    return ruleResult(
      "test_case_issue",
      "high",
      "The reference solution dry-run failed before the agent was evaluated.",
      failedChecks.length > 0 ? failedChecks : [truncateTail(cleanDryLog, 300) || "dry-run failed"],
      "Fix the reference solution, seed, task.yaml checks, or tests so `pnpm case:dry-run <id>` passes locally.",
    );
  }

  if (!dryReport && cleanDryLog && /FAIL\s+/.test(cleanDryLog)) {
    return ruleResult(
      "test_case_issue",
      "high",
      "Dry-run failed without producing a passing case report.",
      [truncateTail(cleanDryLog, 400)],
      "Run `pnpm case:dry-run <id>` locally and fix the failing case setup or solution.",
    );
  }

  if (!agentReport) {
    return ruleResult(
      "infra_or_cli_issue",
      "high",
      "No agent report JSON was written; the runner or CLI aborted before completing.",
      [truncateTail(cleanAgentLog, 400) || "missing agent report"],
      "Inspect the workflow step logs and uploaded artifact for runner/CLI errors.",
    );
  }

  const agent = agentReport.agent ?? {};
  const checks = agentReport.checks ?? [];

  if (agent.timedOut) {
    return ruleResult(
      "infra_or_cli_issue",
      "high",
      "The Mitii agent run timed out before finishing.",
      ["timedOut=true", `durationMs=${agent.durationMs ?? "unknown"}`],
      "Check provider latency/model speed or increase `timeoutSec` in `task.yaml`.",
    );
  }

  if (cleanAgentLog.includes("mitii ›") && cleanAgentLog.includes("Commands: /help")) {
    return ruleResult(
      "infra_or_cli_issue",
      "high",
      "Mitii CLI opened the interactive REPL instead of executing the prompt non-interactively.",
      ["REPL banner (`mitii ›` / `Commands: /help`) detected in agent log."],
      "Verify the CLI invocation passes the subcommand verb (e.g. `mitii run --auto --cwd ... --prompt-file ...`).",
    );
  }

  if (agent.modelCalls === 0 && !agent.skipped) {
    return ruleResult(
      "infra_or_cli_issue",
      "high",
      "The agent made 0 model calls, indicating it exited before invoking the LLM.",
      ["modelCalls=0", `exitCode=${agent.exitCode ?? "unknown"}`],
      "Check CLI flags, provider configuration, and API key environment variables.",
    );
  }

  if (isOnlyMitiiFilesChanged(checks)) {
    return ruleResult(
      "infra_or_cli_issue",
      "medium",
      "The agent only modified files under `.mitii/` and did not touch any workspace source files.",
      [
        `workspace_changed: ${checks.find((c) => c.type === "workspace_changed")?.details}`,
        `modelCalls=${agent.modelCalls ?? "unknown"}`,
      ],
      "Check whether Mitii ran in `ask` mode, hit a provider/auth error, or failed to start in apply/agent mode.",
    );
  }

  const infraMatch = cleanAgentLog.match(INFRA_LOG_RE);
  if (infraMatch && (agent.exitCode !== 0 || (agent.modelCalls ?? 0) === 0)) {
    return ruleResult(
      "infra_or_cli_issue",
      "high",
      `Agent failed with a provider/network/auth error (${infraMatch[0]}).`,
      [infraMatch[0], truncateTail(cleanAgentLog, 300)],
      "Verify `MITII_BASE_URL`, `MITII_API_KEY`, `MITII_MODEL`, and endpoint reachability from the runner.",
    );
  }

  const buildCheck = checks.find((c) => c.type === "build" && !c.passed);
  if (buildCheck) {
    return ruleResult(
      "mitii_issue",
      "high",
      "The reference solution built cleanly, but the agent's changes failed `build`.",
      [truncateTail(stripAnsi(buildCheck.details ?? "build failed"), 500)],
      "Review the agent's build error (syntax error, missing import, or uninstalled package).",
    );
  }

  const wcFailed = checks.find((c) => c.type === "workspace_changed" && !c.passed);
  if (wcFailed) {
    return ruleResult(
      "mitii_issue",
      "medium",
      "The agent made no workspace file changes.",
      [stripAnsi(wcFailed.details ?? "workspace_changed failed")],
      "Check the agent's final response to see why it stopped without editing files.",
    );
  }

  return null;
}

export function parseJudgeJson(rawText) {
  const cleaned = String(rawText ?? "")
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace < 0 || lastBrace <= firstBrace) {
    throw new Error("No JSON object found in judge response");
  }
  const parsed = JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));

  const verdict = VALID_VERDICTS.has(parsed.verdict) ? parsed.verdict : "unclear";
  const confidence = VALID_CONFIDENCE.has(parsed.confidence) ? parsed.confidence : "low";
  const reason = typeof parsed.reason === "string" && parsed.reason.trim()
    ? parsed.reason.trim()
    : "No reason provided by judge.";
  const evidence = Array.isArray(parsed.evidence)
    ? parsed.evidence.map((e) => String(e)).filter(Boolean).slice(0, 6)
    : [];
  const suggested_fix = typeof parsed.suggested_fix === "string" && parsed.suggested_fix.trim()
    ? parsed.suggested_fix.trim()
    : "Inspect the failing test output and prompt.md manually.";

  return { verdict, confidence, reason, evidence, suggested_fix };
}

function buildJudgeUserMessage({ id, caseDir, agentReport, agentLog }) {
  const promptMd = caseDir ? truncateHead(readText(join(caseDir, "prompt.md")), 4000) : "(not found)";
  const taskYaml = caseDir ? truncateHead(readText(join(caseDir, "task.yaml")), 3000) : "(not found)";
  const testFiles = caseDir ? collectFiles(join(caseDir, "tests"), 4, 2500) : [];
  const solutionFiles = caseDir ? collectFiles(join(caseDir, "solution"), 2, 1800) : [];

  const failedChecks = (agentReport?.checks ?? [])
    .filter((c) => !c.passed)
    .map((c) => `- ${c.label ?? c.type}: ${truncateTail(stripAnsi(c.details ?? "failed"), 2000)}`)
    .join("\n");

  const logTail = truncateTail(stripAnsi(agentLog), 6000);

  return [
    `# Failed Case: ${id}`,
    "",
    "## prompt.md (what the agent saw)",
    promptMd,
    "",
    "## task.yaml",
    taskYaml,
    "",
    "## Failing checks",
    failedChecks || "(none listed)",
    "",
    "## tests/ (hidden grading tests)",
    testFiles.length
      ? testFiles.map((f) => `### ${f.path}\n\`\`\`\n${f.content}\n\`\`\``).join("\n\n")
      : "(no files under tests/)",
    "",
    "## solution/ (reference implementation)",
    solutionFiles.length
      ? solutionFiles.map((f) => `### ${f.path}\n\`\`\`\n${f.content}\n\`\`\``).join("\n\n")
      : "(not included)",
    "",
    "## Agent log tail",
    `\`\`\`\n${logTail || "(empty)"}\n\`\`\``,
  ].join("\n");
}

async function runLlmJudge({ recipeText, userMessage, baseUrl, model, apiKey }) {
  const url = `${baseUrl.replace(/\/+$/, "")}/chat/completions`;
  const headers = { "Content-Type": "application/json" };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 90_000);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        model,
        temperature: 0,
        max_tokens: 800,
        messages: [
          { role: "system", content: recipeText },
          { role: "user", content: userMessage },
        ],
      }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`Judge API HTTP ${res.status}: ${body.slice(0, 200)}`);
    }
    const json = await res.json();
    const content = json?.choices?.[0]?.message?.content ?? "";
    return { ...parseJudgeJson(content), stage: "llm-judge", judgeModel: model };
  } finally {
    clearTimeout(timer);
  }
}

export async function triageCases(options) {
  const {
    repoRoot,
    reportsRoot,
    recipePath,
    caseIds = [],
    failedIds = [],
    enableLlm = true,
    judgeBaseUrl = "",
    judgeModel = "",
    judgeApiKey = "",
    prNumber = "",
    mitiiVersion = "",
    evalModel = "",
  } = options;

  const { dryById, agentById } = loadReportsByMode(reportsRoot);
  const caseDirs = findCaseDirsById(repoRoot);
  const recipeText = readText(recipePath);
  const failedSet = new Set(failedIds);

  const allIds = [...new Set([...caseIds, ...failedIds])];
  const summaries = [];
  const triages = [];

  for (const id of allIds) {
    const dryReport = dryById.get(id)?.data ?? null;
    const agentReport = agentById.get(id)?.data ?? null;
    const checks = agentReport?.checks ?? dryReport?.checks ?? [];
    const passedChecks = checks.filter((c) => c.passed).length;
    const agent = agentReport?.agent ?? null;
    const failed = failedSet.has(id) || (agentReport ? !agentReport.passed : dryReport ? !dryReport.passed : true);

    summaries.push({
      id,
      starter: agentReport?.starter ?? dryReport?.starter ?? null,
      dryRun: dryReport ? (dryReport.passed ? "pass" : "FAIL") : "skipped",
      agent: agentReport ? (agentReport.passed ? "pass" : "FAIL") : "skipped",
      outcome: failed ? "FAIL" : "PASS",
      checksPassed: passedChecks,
      checksTotal: checks.length,
      durationMs: agent?.durationMs ?? null,
      modelCalls: agent?.modelCalls ?? null,
      toolCalls: agent?.toolCalls ?? null,
      totalTokens: agent?.totalTokens ?? null,
    });

    if (!failed) continue;

    const safeId = id.replace(/[^a-zA-Z0-9._-]/g, "_");
    const dryLog = readText(join(reportsRoot, "logs", `${safeId}.dry.log`));
    const agentLog = readText(join(reportsRoot, "logs", `${safeId}.agent.log`));

    let result = classifyDeterministic({ dryReport, agentReport, dryLog, agentLog });

    if (!result) {
      if (!enableLlm || !judgeBaseUrl || !judgeModel || !recipeText) {
        result = {
          stage: "skipped",
          verdict: "unclear",
          confidence: "low",
          reason: !enableLlm
            ? "Stage 1 was inconclusive and LLM triage is disabled."
            : "Stage 1 was inconclusive and judge model/base URL is not configured.",
          evidence: [],
          suggested_fix: "Inspect the failing test output and `prompt.md` manually, or configure `JUDGE_BASE_URL` / `JUDGE_MODEL`.",
        };
      } else {
        try {
          const userMessage = buildJudgeUserMessage({
            id,
            caseDir: caseDirs.get(id) ?? null,
            agentReport,
            agentLog,
          });
          result = await runLlmJudge({
            recipeText,
            userMessage,
            baseUrl: judgeBaseUrl,
            model: judgeModel,
            apiKey: judgeApiKey,
          });
        } catch (err) {
          result = {
            stage: "llm-judge-error",
            verdict: "unclear",
            confidence: "low",
            reason: `LLM judge call failed: ${err instanceof Error ? err.message : String(err)}`,
            evidence: [],
            suggested_fix: "Re-run the triage job or inspect the failing test output manually.",
          };
        }
      }
    }

    triages.push({ id, ...result });
  }

  return {
    schemaVersion: 1,
    recipeVersion: RECIPE_VERSION,
    generatedAt: new Date().toISOString(),
    prNumber: prNumber || null,
    mitiiVersion: mitiiVersion || null,
    evalModel: evalModel || null,
    summaries,
    triages,
  };
}

const VERDICT_LABEL = {
  test_case_issue: "Test Case Issue",
  mitii_issue: "Mitii Issue",
  infra_or_cli_issue: "Infra / CLI Issue",
  unclear: "Unclear (Needs Review)",
};

export function renderTriageMarkdown(report) {
  const lines = [
    "<!-- mitii-bench-pr-triage -->",
    "### Mitii Bench — Test Case Summary & Failure Triage",
    "",
    "| Case ID | Starter | Result | Dry-run | Mitii | Checks | Calls (M/T) | Tokens |",
    "| --- | --- | --- | --- | --- | --- | --- | --- |",
  ];

  for (const s of report.summaries) {
    const calls =
      s.modelCalls != null || s.toolCalls != null
        ? `${s.modelCalls ?? "—"}/${s.toolCalls ?? "—"}`
        : "—";
    const tokens = s.totalTokens != null ? s.totalTokens.toLocaleString("en-US") : "—";
    lines.push(
      `| \`${s.id}\` | \`${s.starter ?? "—"}\` | **${s.outcome}** | ${s.dryRun} | ${s.agent} | ${s.checksPassed}/${s.checksTotal} | ${calls} | ${tokens} |`,
    );
  }

  if (report.triages.length > 0) {
    lines.push("", "#### Failure Triage", "");
    for (const t of report.triages) {
      const label = VERDICT_LABEL[t.verdict] ?? t.verdict;
      const stageNote = t.judgeModel ? `${t.stage} · \`${t.judgeModel}\`` : t.stage;
      lines.push(
        `- **\`${t.id}\`** → **${label}** (\`${t.confidence}\` confidence · ${stageNote})`,
        `  - **Reason:** ${t.reason}`,
      );
      if (t.evidence.length > 0) {
        lines.push("  - **Evidence:**");
        for (const ev of t.evidence) {
          lines.push(`    - ${ev.replace(/\r?\n/g, " ").trim()}`);
        }
      }
      lines.push(`  - **Suggested fix:** ${t.suggested_fix}`, "");
    }
  }

  lines.push(
    `<sub>Recipe: <code>recipes/triage-failure.md</code> (${report.recipeVersion}) · Mitii: <code>${report.mitiiVersion ?? "—"}</code> · Model: <code>${report.evalModel ?? "—"}</code></sub>`,
    "",
  );
  return lines.join("\n");
}

const isCli =
  process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname);

if (isCli) {
  const args = parseArgs(process.argv.slice(2));
  const readLines = (p) =>
    p && existsSync(p)
      ? readFileSync(p, "utf8")
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

  const report = await triageCases({
    repoRoot: resolve(args.root ?? process.cwd()),
    reportsRoot: resolve(args.reports ?? "reports"),
    recipePath: resolve(args.recipe ?? "recipes/triage-failure.md"),
    caseIds: readLines(args["cases-file"]),
    failedIds: readLines(args["failed-file"]),
    enableLlm: args["enable-llm"] !== "false",
    judgeBaseUrl: args["judge-base-url"] ?? process.env.JUDGE_BASE_URL ?? "",
    judgeModel: args["judge-model"] ?? process.env.JUDGE_MODEL ?? "",
    judgeApiKey: process.env.JUDGE_API_KEY ?? "",
    prNumber: args["pr-number"] ?? "",
    mitiiVersion: args["mitii-version"] ?? "",
    evalModel: args["eval-model"] ?? "",
  });

  const md = renderTriageMarkdown(report);

  if (args["out-json"]) {
    const p = resolve(args["out-json"]);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, `${JSON.stringify(report, null, 2)}\n`);
  }
  if (args["out-md"]) {
    const p = resolve(args["out-md"]);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, md);
  }

  process.stdout.write(md);
}
