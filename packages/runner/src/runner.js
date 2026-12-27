import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { readMitiiSessionMetrics, runMitiiAgent } from "@mitii-bench/adapter-mitii";
import { runCheckSuite } from "@mitii-bench/checks";
import { loadConfig } from "./config.js";
import {
  discoverProjects,
  discoverTasks,
  loadTaskDir,
  parseTaskRef,
} from "./loader.js";
import { repoRoot, reportsDir, workspacesDir } from "./paths.js";
import { runProcess } from "./process.js";
import { diffSnapshots, snapshotTree } from "./snapshot.js";
import {
  applyPatch,
  createWorkspace,
  ensureWorkspacePackages,
  initGitWorkspace,
  linkFixtureNodeModules,
  materializeNodeModules,
} from "./workspace.js";

function makeDryRunBeforeCheck(workspacePath, seededSnap) {
  return async (check) => {
    if (check.type === "agent_exit") {
      return { type: "agent_exit", passed: true, details: "dry-run" };
    }
    if (check.type === "workspace_changed") {
      const solvedSnap = snapshotTree(workspacePath);
      const changed = diffSnapshots(seededSnap, solvedSnap).filter(
        (p) =>
          !p.startsWith("node_modules") &&
          !p.startsWith("__bench__") &&
          !p.startsWith("tests/") &&
          !p.includes("/__bench__/") &&
          !p.includes("oracle.test.js") &&
          !p.includes(".test.") &&
          !p.startsWith("package-lock.json"),
      );
      return {
        type: "workspace_changed",
        passed: changed.length > 0,
        details: changed.join(", "),
      };
    }
    return null;
  };
}

function sumNullable(values) {
  const nums = values.filter((v) => typeof v === "number" && Number.isFinite(v));
  return nums.length > 0 ? nums.reduce((a, b) => a + b, 0) : null;
}

export async function dryRunTask(taskIdOrPath, options = {}) {
  const root = repoRoot();
  const task = resolveTask(root, taskIdOrPath);
  const runId = options.runId ?? `dry-${Date.now()}`;
  const starterPath = task.starterPath ?? task.fixturePath;
  const ws = createWorkspace({
    fixturePath: starterPath,
    workspacesRoot: workspacesDir(root),
    runId,
    caseId: (task.runId ?? task.id).replaceAll("@", "__"),
    keep: options.keep ?? true,
  });

  try {
    await prepareWorkspace(ws.path, task);

    if (task.steps?.length > 0) {
      const stepReports = [];
      const allChecks = [];
      for (const step of task.steps) {
        const before = snapshotTree(ws.path);
        await applySolution(ws.path, task, step);
        await ensureWorkspacePackages(ws.path, task, starterPath);
        const after = snapshotTree(ws.path);
        const results = await runCheckSuite(
          step.checks,
          { output: "dry-run", agentExitCode: 0, workspace: ws.path, before, after },
          { beforeCheck: makeDryRunBeforeCheck(ws.path, before) },
        );
        const stepPassed = results.every((r) => r.passed);
        stepReports.push({ id: step.id, passed: stepPassed, checks: results });
        for (const r of results) allChecks.push({ ...r, step: step.id });
        if (!stepPassed && step.stopOnFail !== false) break;
      }
      const passed =
        stepReports.length === task.steps.length && stepReports.every((s) => s.passed);
      const report = {
        id: task.runId ?? task.id,
        starter: task.starter,
        base: task.starter,
        mode: "dry-run",
        passed,
        workspace: ws.path,
        steps: stepReports,
        checks: allChecks,
      };
      writeCaseReport(root, runId, report);
      return report;
    }

    const seededSnap = snapshotTree(ws.path);
    await applySolution(ws.path, task);
    await ensureWorkspacePackages(ws.path, task, starterPath);
    const before = seededSnap;
    const after = snapshotTree(ws.path);
    applyTests(ws.path, task);
    const results = await runCheckSuite(
      task.checks,
      {
        output: "dry-run",
        agentExitCode: 0,
        workspace: ws.path,
        before,
        after,
      },
      { beforeCheck: makeDryRunBeforeCheck(ws.path, seededSnap) },
    );
    const passed = results.every((r) => r.passed);
    const report = {
      id: task.runId ?? task.id,
      starter: task.starter,
      base: task.starter,
      mode: "dry-run",
      passed,
      workspace: ws.path,
      checks: results,
    };
    writeCaseReport(root, runId, report);
    return report;
  } finally {
    if (!options.keep) ws.cleanup();
  }
}

export async function runTask(taskIdOrPath, options = {}) {
  const root = repoRoot();
  const config = loadConfig(root);
  const task = resolveTask(root, taskIdOrPath);
  const runId = options.runId ?? `run-${new Date().toISOString().replace(/[:.]/g, "-")}`;
  const starterPath = task.starterPath ?? task.fixturePath;
  const ws = createWorkspace({
    fixturePath: starterPath,
    workspacesRoot: workspacesDir(root),
    runId,
    caseId: (task.runId ?? task.id).replaceAll("@", "__"),
    keep: options.keep ?? config.keepWorkspaces,
  });

  await prepareWorkspace(ws.path, task);

  if (task.steps?.length > 0) {
    const stepReports = [];
    const allChecks = [];
    const sessions = [];
    let lastAgent = { exitCode: 0, stdout: "", stderr: "", durationMs: 0, timedOut: false, skipped: false };

    for (let i = 0; i < task.steps.length; i += 1) {
      const step = task.steps[i];
      const before = snapshotTree(ws.path);
      let agentResult = { exitCode: 0, stdout: "", stderr: "", durationMs: 0, timedOut: false, skipped: false };

      if (!options.skipAgent) {
        agentResult = await runMitiiAgent({
          workspace: ws.path,
          prompt: step.prompt,
          mode: step.mode ?? task.agent?.mode ?? "agent",
          timeoutSec: step.timeoutSec ?? task.timeoutSec ?? config.timeoutSec ?? 300,
          mitiiBin: config.mitiiBin,
          env: config.env ?? {},
          initWorkspace: i === 0,
          forcePlanningDepth: config.forcePlanningDepth,
        });
        lastAgent = agentResult;
        const session = readMitiiSessionMetrics(ws.path);
        if (session) sessions.push(session);
        agentResult = {
          ...agentResult,
          session,
        };
      }

      const after = snapshotTree(ws.path);
      await ensureWorkspacePackages(ws.path, task, starterPath);
      const results = await runCheckSuite(step.checks, {
        output: `${agentResult.stdout}\n${agentResult.stderr}`,
        agentExitCode: agentResult.exitCode,
        workspace: ws.path,
        before,
        after,
      });
      const stepPassed = results.every((r) => r.passed);
      const session = agentResult.session;
      stepReports.push({
        id: step.id,
        passed: stepPassed,
        exitCode: agentResult.exitCode,
        durationMs:
          session?.durationMs && session.durationMs > 0
            ? session.durationMs
            : agentResult.durationMs,
        planningDepth: session?.planningDepth ?? null,
        taskBand: session?.taskBand ?? null,
        taskSizeSource: session?.taskSizeSource ?? null,
        promotionHistory: session?.promotionHistory ?? null,
        outcomeClass: session?.outcomeClass ?? null,
        checks: results,
      });
      for (const r of results) allChecks.push({ ...r, step: step.id });
      if (!stepPassed && step.stopOnFail !== false) break;
    }

    const passed =
      stepReports.length === task.steps.length && stepReports.every((s) => s.passed);
    const report = {
      id: task.runId ?? task.id,
      starter: task.starter,
      base: task.starter,
      mode: options.skipAgent ? "grade-only" : "agent",
      passed,
      agent: {
        exitCode: lastAgent.exitCode,
        durationMs: stepReports.reduce((a, s) => a + (s.durationMs ?? 0), 0),
        timedOut: Boolean(lastAgent.timedOut),
        skipped: Boolean(lastAgent.skipped),
        model: sessions.at(-1)?.model ?? null,
        startTime: sessions[0]?.startTime ?? null,
        endTime: sessions.at(-1)?.endTime ?? null,
        inputTokens: sumNullable(sessions.map((s) => s.inputTokens)),
        outputTokens: sumNullable(sessions.map((s) => s.outputTokens)),
        totalTokens: sumNullable(sessions.map((s) => s.totalTokens)),
        modelCalls: sumNullable(sessions.map((s) => s.modelCalls)),
        toolCalls: sumNullable(sessions.map((s) => s.toolCalls)),
        route: sessions.at(-1)?.route ?? null,
        routes: sessions.flatMap((s) => s.routes ?? (s.route ? [s.route] : [])),
        planningDepth: sessions.at(-1)?.planningDepth ?? null,
        plateId: sessions.at(-1)?.plateId ?? null,
        planGate: sessions.at(-1)?.planGate ?? null,
        taskBand: sessions.at(-1)?.taskBand ?? null,
        taskSizeSource: sessions.at(-1)?.taskSizeSource ?? null,
        promotionHistory: sessions.flatMap((s) => s.promotionHistory ?? []),
        outcomeClass: sessions.at(-1)?.outcomeClass ?? null,
      },
      workspace: ws.path,
      steps: stepReports,
      checks: allChecks,
    };
    writeCaseReport(root, runId, report);
    return report;
  }

  const before = snapshotTree(ws.path);
  let agentResult = { exitCode: 0, stdout: "", stderr: "", durationMs: 0, skipped: false };

  if (!options.skipAgent) {
    agentResult = await runMitiiAgent({
      workspace: ws.path,
      prompt: task.prompt,
      mode: task.agent?.mode ?? "agent",
      timeoutSec: task.timeoutSec ?? config.timeoutSec ?? 300,
      mitiiBin: config.mitiiBin,
      env: config.env ?? {},
      forcePlanningDepth: config.forcePlanningDepth,
    });
  }

  const after = snapshotTree(ws.path);
  await ensureWorkspacePackages(ws.path, task, starterPath);
  applyTests(ws.path, task);
  const results = await runCheckSuite(task.checks, {
    output: `${agentResult.stdout}\n${agentResult.stderr}`,
    agentExitCode: agentResult.exitCode,
    workspace: ws.path,
    before,
    after,
  });

  const session = options.skipAgent ? null : readMitiiSessionMetrics(ws.path);
  const report = {
    id: task.runId ?? task.id,
    starter: task.starter,
    base: task.starter,
    mode: options.skipAgent ? "grade-only" : "agent",
    passed: results.every((r) => r.passed),
    agent: {
      exitCode: agentResult.exitCode,
      durationMs:
        session?.durationMs && session.durationMs > 0
          ? session.durationMs
          : agentResult.durationMs,
      timedOut: agentResult.timedOut,
      skipped: agentResult.skipped,
      model: session?.model ?? null,
      startTime: session?.startTime ?? null,
      endTime: session?.endTime ?? null,
      inputTokens: session?.inputTokens ?? null,
      outputTokens: session?.outputTokens ?? null,
      totalTokens: session?.totalTokens ?? null,
      modelCalls: session?.modelCalls ?? null,
      toolCalls: session?.toolCalls ?? null,
      route: session?.route ?? null,
      routes: session?.routes ?? null,
      planningDepth: session?.planningDepth ?? null,
      plateId: session?.plateId ?? null,
      planGate: session?.planGate ?? null,
      taskBand: session?.taskBand ?? null,
      taskSizeSource: session?.taskSizeSource ?? null,
      promotionHistory: session?.promotionHistory ?? null,
      outcomeClass: session?.outcomeClass ?? null,
    },
    workspace: ws.path,
    checks: results,
  };
  writeCaseReport(root, runId, report);
  return report;
}

export async function runProject(projectId, options = {}) {
  const root = repoRoot();
  const projects = discoverProjects(root);
  const project = projects.find((p) => p.projectId === projectId);
  if (!project) throw new Error(`Project not found: ${projectId}`);

  const config = loadConfig(root);
  const dryRun = Boolean(options.dryRun);
  const runId = options.runId ?? `project-${Date.now()}`;
  const lastStep = project.steps[project.steps.length - 1].step;
  const startStep = Number(options.stepFrom ?? 1);
  const endStep = Number(options.stepTo ?? lastStep);
  if (!project.steps.some((s) => s.step >= startStep && s.step <= endStep)) {
    throw new Error(`No steps in range ${startStep}..${endStep} for ${project.projectId}`);
  }

  const first = project.steps[0].task;
  const starterPath = first.starterPath ?? first.fixturePath;
  const ws = createWorkspace({
    fixturePath: starterPath,
    workspacesRoot: workspacesDir(root),
    runId,
    caseId: project.projectId,
    keep: true,
  });
  if (project.isolateNodeModules !== false) {
    materializeNodeModules(starterPath, ws.path);
  }

  // Checkpoint: steps before stepFrom are replayed from their seed + reference solution.
  for (const step of project.steps) {
    if (step.step >= startStep) break;
    await prepareProjectStep(ws.path, step.task);
    await applySolution(ws.path, step.task);
  }

  const stepReports = [];
  let agentRuns = 0;
  let gitReady = !first.setup?.git;
  for (const step of project.steps) {
    if (step.step < startStep || step.step > endStep) continue;
    const task = step.task;
    await prepareProjectStep(ws.path, task);
    if (!gitReady) {
      await initGitWorkspace(ws.path);
      gitReady = true;
    }

    const before = snapshotTree(ws.path);
    let agentResult = { exitCode: 0, stdout: "", stderr: "", skipped: true, timedOut: false, durationMs: 0 };
    let session = null;
    if (dryRun) {
      await applySolution(ws.path, task);
    } else {
      agentResult = await runMitiiAgent({
        workspace: ws.path,
        prompt: task.prompt,
        mode: task.agent?.mode ?? "agent",
        timeoutSec: task.timeoutSec ?? config.timeoutSec ?? 300,
        mitiiBin: config.mitiiBin,
        env: config.env ?? {},
        initWorkspace: agentRuns === 0,
        forcePlanningDepth: config.forcePlanningDepth,
      });
      agentRuns += 1;
      if (!agentResult.skipped) session = readMitiiSessionMetrics(ws.path);
      if (agentResult.skipped && options.allowSolutionFallback) {
        await applySolution(ws.path, task);
      }
    }
    const after = snapshotTree(ws.path);
    await ensureWorkspacePackages(ws.path, task, starterPath);

    const visibleSteps = project.steps.filter((s) => s.step <= step.step);
    const copied = applyProjectTests(ws.path, visibleSteps);
    const context = {
      output: dryRun ? "dry-run" : `${agentResult.stdout}\n${agentResult.stderr}`,
      agentExitCode: agentResult.exitCode,
      workspace: ws.path,
      before,
      after,
    };
    const results = [];
    try {
      results.push(
        ...(await runCheckSuite(
          task.checks,
          context,
          dryRun ? { beforeCheck: makeDryRunBeforeCheck(ws.path, before) } : {},
        )),
      );
      if (project.cumulative && step.regression !== false) {
        for (const prev of visibleSteps) {
          if (prev.step >= step.step) break;
          const regressionChecks = prev.task.checks.filter(
            (check) => !PROJECT_STEP_ONLY_CHECKS.has(check.type),
          );
          const regResults = await runCheckSuite(regressionChecks, context);
          for (const r of regResults) results.push({ ...r, regressionFrom: prev.task.id });
        }
      }
    } finally {
      removeProjectTests(copied);
    }

    const report = {
      projectId: project.projectId,
      step: step.step,
      id: task.id,
      mode: dryRun ? "dry-run" : "agent",
      passed: results.every((r) => r.passed),
      agent: dryRun ? { skipped: true } : summarizeAgent(agentResult, session),
      checks: results,
      workspace: ws.path,
    };
    stepReports.push(report);
    writeCaseReport(root, runId, report);
    if (!report.passed && !options.continueOnFail) break;
  }

  const summary = {
    id: project.projectId,
    projectId: project.projectId,
    mode: dryRun ? "dry-run" : "agent",
    passed:
      stepReports.length > 0 &&
      stepReports.every((r) => r.passed) &&
      stepReports[stepReports.length - 1].step === endStep,
    range: { from: startStep, to: endStep },
    workspace: ws.path,
    steps: stepReports,
  };
  writeCaseReport(root, runId, { ...summary, agent: null });
  return summary;
}

const PROJECT_STEP_ONLY_CHECKS = new Set([
  "agent_exit",
  "workspace_changed",
  "workspace_unchanged",
  "start",
  "stop",
  "pretest",
  "posttest",
]);

async function prepareProjectStep(workspace, task) {
  prepareSetup(workspace, task);
  await applySeed(workspace, task);
  if (task.setup?.script) {
    await runShellScript(
      workspace,
      task.setup.script,
      { BENCH_CASE_DIR: task.caseDir, ...task.setup.env },
      `${task.id}:setup.script`,
    );
  }
}

/**
 * Copy hidden tests of every visible step into workspace/tests. Returns what to undo:
 * files we created are deleted, files we overwrote are restored.
 */
function applyProjectTests(workspace, steps) {
  const undo = new Map();
  for (const { task } of steps) {
    const testsDir = task.testsDir ?? join(task.caseDir, "tests");
    if (!existsSync(testsDir) || !statSync(testsDir).isDirectory()) continue;
    for (const rel of listFiles(testsDir)) {
      const to = join(workspace, "tests", rel);
      if (!undo.has(to)) {
        undo.set(to, existsSync(to) ? readFileSync(to) : null);
      }
      mkdirSync(dirname(to), { recursive: true });
      cpSync(join(testsDir, rel), to);
    }
  }
  return undo;
}

function removeProjectTests(undo) {
  for (const [path, original] of undo) {
    if (original) writeFileSync(path, original);
    else rmSync(path, { force: true });
  }
  const dirs = [...new Set([...undo.keys()].map((p) => dirname(p)))].sort(
    (a, b) => b.length - a.length,
  );
  for (const dir of dirs) {
    let current = dir;
    while (existsSync(current) && readdirSync(current).length === 0) {
      rmSync(current, { recursive: true, force: true });
      current = dirname(current);
    }
  }
}

function listFiles(dir, rel = "") {
  const out = [];
  for (const entry of readdirSync(dir)) {
    if (entry === ".gitkeep") continue;
    const relPath = rel ? `${rel}/${entry}` : entry;
    if (statSync(join(dir, entry)).isDirectory()) out.push(...listFiles(join(dir, entry), relPath));
    else out.push(relPath);
  }
  return out;
}

function summarizeAgent(agentResult, session) {
  return {
    exitCode: agentResult.exitCode,
    durationMs:
      session?.durationMs && session.durationMs > 0 ? session.durationMs : agentResult.durationMs,
    timedOut: agentResult.timedOut,
    skipped: agentResult.skipped,
    model: session?.model ?? null,
    startTime: session?.startTime ?? null,
    endTime: session?.endTime ?? null,
    inputTokens: session?.inputTokens ?? null,
    outputTokens: session?.outputTokens ?? null,
    totalTokens: session?.totalTokens ?? null,
    modelCalls: session?.modelCalls ?? null,
    toolCalls: session?.toolCalls ?? null,
    route: session?.route ?? null,
    routes: session?.routes ?? null,
    planningDepth: session?.planningDepth ?? null,
    plateId: session?.plateId ?? null,
    taskBand: session?.taskBand ?? null,
    taskSizeSource: session?.taskSizeSource ?? null,
    promotionHistory: session?.promotionHistory ?? null,
    outcomeClass: session?.outcomeClass ?? null,
  };
}

export async function validateAll(root = repoRoot()) {
  const tasks = discoverTasks(root);
  const errors = [];
  const ids = new Set();
  for (const t of tasks) {
    if (t.error) {
      errors.push({ path: t.relativeDir, error: t.error });
      continue;
    }
    const key = t.runId ?? t.id;
    if (ids.has(key)) errors.push({ path: t.relativeDir, error: `Duplicate run id: ${key}` });
    ids.add(key);
  }
  try {
    discoverProjects(root);
  } catch (error) {
    errors.push({ path: "projects", error: error.message });
  }
  return { ok: errors.length === 0, count: ids.size, errors };
}

async function prepareWorkspace(workspace, task) {
  prepareSetup(workspace, task);
  await applySeed(workspace, task);
  if (task.setup?.git) {
    await initGitWorkspace(workspace);
  }
  if (task.setup?.script) {
    await runShellScript(
      workspace,
      task.setup.script,
      { BENCH_CASE_DIR: task.caseDir, ...task.setup.env },
      "setup.script",
    );
  }
}

async function runShellScript(workspace, script, extraEnv = {}, label = "script") {
  const env = { ...process.env, CI: "1", ...extraEnv };
  delete env.GIT_DIR;
  delete env.GIT_WORK_TREE;
  const res = await runProcess({
    command: script,
    cwd: workspace,
    timeoutMs: 120000,
    shell: true,
    env,
  });
  if (res.exitCode !== 0) {
    throw new Error(
      `${label} failed (exit ${res.exitCode}): ${String(res.stderr || res.stdout).trim().slice(0, 800)}`,
    );
  }
  return res;
}

function prepareSetup(workspace, task) {
  const mock = task.setup?.mock;
  if (!mock) return;
  const candidates = [
    join(task.caseDir, mock),
    join(task.caseDir, "resources", mock),
  ];
  const from = candidates.find((p) => existsSync(p));
  if (!from) {
    throw new Error(`setup.mock not found: ${mock}`);
  }
  cpSync(from, join(workspace, mock.includes("/") ? mock.split("/").pop() : mock));
}

/**
 * Overlay case `seed/` onto the starter before the agent (or before solution in dry-run).
 * Agents see seed content as the starting tree; they never see the case `seed/` folder itself.
 */
async function applySeed(workspace, task) {
  const seedDir = task.seedDir ?? join(task.caseDir, "seed");
  let copyFrom = null;
  if (existsSync(seedDir) && statSync(seedDir).isDirectory()) {
    const entries = readdirSync(seedDir).filter((e) => e !== ".gitkeep");
    if (entries.length > 0) copyFrom = seedDir;
  }

  if (copyFrom) {
    const copied = walkCopy(copyFrom, workspace);
    linkFixtureNodeModules(task.starterPath ?? task.fixturePath, workspace);
    return { method: copied ? "seed-dir" : "noop" };
  }
  if (task.seedPatch && existsSync(task.seedPatch)) {
    return applyPatch(workspace, task.seedPatch);
  }
  return { method: "noop" };
}

async function applySolution(workspace, task, step = null) {
  const scriptEnv = { BENCH_CASE_DIR: task.caseDir, ...task.setup?.env };
  if (step?.solutionScript) {
    await runShellScript(workspace, step.solutionScript, scriptEnv, `step:${step.id}:solutionScript`);
    return { method: "step-solution-script" };
  }
  if (!step && task.solutionScript) {
    await runShellScript(workspace, task.solutionScript, scriptEnv, "solutionScript");
    return { method: "solution-script" };
  }
  if (!step && task.solutionScriptPath && existsSync(task.solutionScriptPath)) {
    const script = readFileSync(task.solutionScriptPath, "utf8");
    await runShellScript(workspace, script, scriptEnv, "solution.sh");
    return { method: "solution-sh" };
  }

  const solutionDir = task.solutionDir ?? join(task.caseDir, "solution");
  const legacyPerStarter = join(task.caseDir, "resources", "solution", task.starter);
  const legacyPerBase = join(task.caseDir, "resources", "solution", `base-${task.starter}`);
  const legacyFlat = join(task.caseDir, "resources", "solution");

  let copyFrom = null;
  for (const candidate of [solutionDir, legacyPerStarter, legacyPerBase, legacyFlat]) {
    if (!existsSync(candidate) || !statSync(candidate).isDirectory()) continue;
    const entries = readdirSync(candidate).filter((e) => e !== ".gitkeep" && !e.startsWith("base-"));
    if (entries.length === 0) continue;
    // Prefer flat file trees (not only nested base-* dirs)
    const hasContent = entries.some((e) => {
      const p = join(candidate, e);
      return statSync(p).isFile() || (statSync(p).isDirectory() && !e.startsWith("base-"));
    });
    if (hasContent || candidate === solutionDir) {
      copyFrom = candidate;
      break;
    }
  }

  if (copyFrom) {
    const copied = walkCopy(copyFrom, workspace);
    linkFixtureNodeModules(task.starterPath ?? task.fixturePath, workspace);
    return { method: copied ? "solution-dir" : "noop" };
  }
  if (existsSync(task.solutionPatch)) {
    return applyPatch(workspace, task.solutionPatch);
  }
  return { method: "noop" };
}

/**
 * Copy agent-hidden tests into the workspace for checking only.
 */
function applyTests(workspace, task) {
  const testsDir = task.testsDir ?? join(task.caseDir, "tests");
  const legacyPerStarter = join(task.caseDir, "resources", "oracle", task.starter);
  const legacyPerBase = join(task.caseDir, "resources", "oracle", `base-${task.starter}`);
  const legacyFlat = join(task.caseDir, "resources", "oracle");

  let copyFrom = null;
  for (const candidate of [testsDir, legacyPerStarter, legacyPerBase, legacyFlat]) {
    if (!existsSync(candidate) || !statSync(candidate).isDirectory()) continue;
    const entries = readdirSync(candidate).filter(
      (e) => e !== ".gitkeep" && !e.startsWith("base-"),
    );
    if (entries.length > 0) {
      copyFrom = candidate;
      break;
    }
  }
  if (!copyFrom) return { method: "noop" };
  // Case `tests/` holds flat files (ui.test.jsx); copy into workspace/tests/.
  // Legacy oracle trees already include __bench__/ or test/ — copy at workspace root.
  const dest =
    copyFrom === testsDir || /[/\\]tests$/.test(copyFrom)
      ? join(workspace, "tests")
      : workspace;
  mkdirSync(dest, { recursive: true });
  const copied = walkCopy(copyFrom, dest);
  return { method: copied ? "tests-dir" : "noop" };
}

function walkCopy(src, destRoot, rel = "") {
  let copied = 0;
  for (const entry of readdirSync(src)) {
    if (entry === ".gitkeep") continue;
    const from = join(src, entry);
    const relPath = rel ? `${rel}/${entry}` : entry;
    if (statSync(from).isDirectory()) {
      copied += walkCopy(from, destRoot, relPath);
    } else {
      const to = join(destRoot, relPath);
      mkdirSync(join(to, ".."), { recursive: true });
      cpSync(from, to);
      copied += 1;
    }
  }
  return copied;
}

function resolveTask(root, taskIdOrPath) {
  if (existsSync(join(taskIdOrPath, "task.yaml"))) {
    return loadTaskDir(taskIdOrPath, root);
  }
  const { id } = parseTaskRef(taskIdOrPath);
  const tasks = discoverTasks(root, { id });
  const hit =
    tasks.find((t) => !t.error && (t.runId === taskIdOrPath || t.instanceId === taskIdOrPath)) ||
    tasks.find((t) => !t.error && t.id === id);
  if (!hit) {
    throw new Error(`Task not found: ${taskIdOrPath}`);
  }
  return hit;
}

function writeCaseReport(root, runId, report) {
  const dir = join(reportsDir(root), "runs", runId, "cases");
  mkdirSync(dir, { recursive: true });
  const name = report.id ?? `step-${report.step}`;
  writeFileSync(join(dir, `${name}.json`), `${JSON.stringify(report, null, 2)}\n`);
  const checkLines =
    Array.isArray(report.steps) && report.steps.length > 0
      ? report.steps.flatMap((s) => [
          `### Step: \`${s.id}\` (${s.passed ? "PASS" : "FAIL"})`,
          "",
          ...(s.checks ?? []).map(
            (c) => `- ${c.passed ? "PASS" : "FAIL"} \`${c.type}\`${c.details ? ` — ${c.details}` : ""}`,
          ),
          "",
        ])
      : [
          ...(report.checks ?? []).map(
            (c) => `- ${c.passed ? "PASS" : "FAIL"} \`${c.type}\`${c.details ? ` — ${c.details}` : ""}`,
          ),
          "",
        ];
  const lines = [
    `# ${name}`,
    "",
    `Passed: **${report.passed}**`,
    "",
    ...formatAgentMarkdown(report.agent),
    "## Checks",
    "",
    ...checkLines,
  ];
  writeFileSync(join(dir, `${name}.md`), lines.join("\n"));
}

function formatAgentMarkdown(agent) {
  if (!agent || agent.skipped) {
    return ["## Agent", "", "_No agent session (dry-run / skipped)._", ""];
  }
  const totalMs = agent.durationMs;
  const totalLabel =
    totalMs == null ? "n/a" : `${(totalMs / 1000).toFixed(1)}s (${totalMs}ms)`;
  return [
    "## Agent",
    "",
    `| Field | Value |`,
    `| --- | --- |`,
    `| Model | ${agent.model ?? "n/a"} |`,
    `| Start | ${agent.startTime ?? "n/a"} |`,
    `| End | ${agent.endTime ?? "n/a"} |`,
    `| Total time | ${totalLabel} |`,
    `| Input tokens | ${agent.inputTokens ?? "n/a"} |`,
    `| Output tokens | ${agent.outputTokens ?? "n/a"} |`,
    `| Total tokens | ${agent.totalTokens ?? "n/a"} |`,
    `| Path | ${agent.planningDepth ?? "n/a"} |`,
    `| Routes | ${(agent.routes ?? []).join(" → ") || agent.route || "n/a"} |`,
    `| Plate | ${agent.plateId ?? "n/a"} |`,
    `| Task band | ${agent.taskBand ?? "n/a"} |`,
    `| Size source | ${agent.taskSizeSource ?? "n/a"} |`,
    `| Escalated | ${Array.isArray(agent.promotionHistory) && agent.promotionHistory.length > 1 ? "yes" : "no"} |`,
    `| Outcome | ${agent.outcomeClass ?? "n/a"} |`,
    "",
  ];
}
