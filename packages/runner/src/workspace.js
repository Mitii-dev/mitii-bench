import {
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { runProcess } from "./process.js";

const IGNORE_ON_COPY = new Set(["node_modules", ".git", "dist", "build", ".next"]);

export function createWorkspace({ fixturePath, workspacesRoot, runId, caseId, keep = false }) {
  const dest = join(workspacesRoot, runId, caseId);
  if (existsSync(dest)) rmSync(dest, { recursive: true, force: true });
  mkdirSync(dirname(dest), { recursive: true });
  copyFixture(fixturePath, dest);
  linkFixtureNodeModules(fixturePath, dest);
  return {
    path: dest,
    cleanup() {
      if (!keep && existsSync(dest)) rmSync(dest, { recursive: true, force: true });
    },
  };
}

function copyFixture(src, dest) {
  cpSync(src, dest, {
    recursive: true,
    filter: (source) => {
      const base = source.split(/[/\\]/).pop();
      return !IGNORE_ON_COPY.has(base);
    },
  });
}

export function linkFixtureNodeModules(fixturePath, workspacePath) {
  const nm = join(fixturePath, "node_modules");
  const dest = join(workspacePath, "node_modules");
  if (!existsSync(nm) || existsSync(dest)) return;
  try {
    symlinkSync(nm, dest, "junction");
  } catch {
    // dry-run file checks may still work without deps
  }
}

/**
 * Replace the shared node_modules symlink with a real copy so installs inside the
 * workspace (npm install axios, npm ci, …) never write into the starter.
 */
export function materializeNodeModules(fixturePath, workspacePath) {
  const nm = join(fixturePath, "node_modules");
  const dest = join(workspacePath, "node_modules");
  if (lstatExists(dest)) {
    if (!lstatSync(dest).isSymbolicLink()) return { method: "existing" };
    unlinkSync(dest);
  }
  if (!existsSync(nm)) return { method: "missing-starter-node_modules" };
  cpSync(nm, dest, { recursive: true, verbatimSymlinks: true });
  return { method: "copied" };
}

function lstatExists(path) {
  try {
    lstatSync(path);
    return true;
  } catch {
    return false;
  }
}

/**
 * Initialize an isolated git repo inside a benchmark workspace and create a
 * clean baseline commit of the starter + seed tree.
 *
 * Excludes `.mitii/` and `node_modules/` via `.git/info/exclude` (instead of
 * `.gitignore`) so the working tree stays clean and `git clean -fd` preserves
 * Mitii session logs needed for metrics.
 */
export async function initGitWorkspace(workspacePath) {
  const env = { ...process.env };
  delete env.GIT_DIR;
  delete env.GIT_WORK_TREE;

  const git = async (args) => {
    const res = await runProcess({
      command: "git",
      args,
      cwd: workspacePath,
      timeoutMs: 30000,
      env,
    });
    if (res.exitCode !== 0) {
      throw new Error(
        `git ${args.join(" ")} failed (exit ${res.exitCode}): ${String(res.stderr || res.stdout).trim()}`,
      );
    }
    return res;
  };

  const initRes = await runProcess({
    command: "git",
    args: ["init", "-b", "main"],
    cwd: workspacePath,
    timeoutMs: 30000,
    env,
  });
  if (initRes.exitCode !== 0) {
    await git(["init"]);
  }

  await git(["config", "user.name", "mitii-bench"]);
  await git(["config", "user.email", "bench@mitii.local"]);
  await git(["config", "commit.gpgsign", "false"]);

  const excludePath = join(workspacePath, ".git", "info", "exclude");
  mkdirSync(dirname(excludePath), { recursive: true });
  const existing = existsSync(excludePath) ? readFileSync(excludePath, "utf8") : "";
  const lines = new Set(existing.split(/\r?\n/).filter(Boolean));
  lines.add(".mitii/");
  lines.add("node_modules/");
  writeFileSync(excludePath, `${[...lines].join("\n")}\n`, "utf8");

  await git(["add", "-A"]);
  await git(["commit", "--allow-empty", "-m", "chore: initial baseline"]);
}

function packageResolves(root, name) {
  return existsSync(join(root, "node_modules", name)) || existsSync(join(root, "node_modules", name.split("/")[0]));
}

/**
 * Install extra packages only when they are not already resolvable from the
 * fixture node_modules symlink. Avoids multi-minute full `npm install` timeouts.
 */
export async function ensureWorkspacePackages(workspacePath, task, fixturePath) {
  const declared = Array.isArray(task?.packages) ? task.packages.filter(Boolean) : [];
  const fixtureRoot = fixturePath ?? task?.fixturePath ?? "";
  const missing = declared.filter(
    (name) => !packageResolves(workspacePath, name) && !packageResolves(fixtureRoot, name),
  );
  if (missing.length === 0) {
    return { method: "skipped", installed: false };
  }

  const nm = join(workspacePath, "node_modules");
  const fixtureNm = join(fixtureRoot, "node_modules");
  if (existsSync(nm)) {
    try {
      const st = lstatSync(nm);
      if (st.isSymbolicLink()) unlinkSync(nm);
    } catch {
      // continue
    }
  }
  if (!existsSync(nm) && existsSync(fixtureNm)) {
    try {
      cpSync(fixtureNm, nm, { recursive: true });
    } catch {
      // fall through to npm install
    }
  }

  const specs = missing.map((name) => JSON.stringify(name)).join(" ");
  const execution = await runProcess({
    command: `npm install --no-fund --no-audit --prefer-offline ${specs}`,
    cwd: workspacePath,
    timeoutMs: 180000,
    shell: true,
    env: { CI: "1", npm_config_fund: "false", npm_config_audit: "false" },
  });
  if (execution.exitCode !== 0) {
    throw new Error(
      `npm install failed in workspace (exit ${execution.exitCode}): ${String(execution.stderr || execution.stdout).slice(0, 800)}`,
    );
  }
  return { method: "npm-install", installed: true, packages: missing, durationMs: execution.durationMs };
}

export async function applyPatch(workspace, patchPath) {
  if (!existsSync(patchPath)) {
    throw new Error(`patch not found: ${patchPath}`);
  }

  for (const args of [
    ["apply", "--unsafe-paths", "-p0", patchPath],
    ["apply", "--unsafe-paths", "-p1", patchPath],
  ]) {
    const git = await runProcess({
      command: "git",
      args,
      cwd: workspace,
      timeoutMs: 15000,
    });
    if (git.exitCode === 0) return { method: `git-${args[2]}` };
  }

  const patch = readFileSync(patchPath, "utf8");
  applyUnifiedDiff(workspace, patch);
  return { method: "builtin" };
}

function applyUnifiedDiff(workspace, patch) {
  const files = splitDiffFiles(patch);
  if (files.length === 0) throw new Error("Empty or unsupported patch");
  for (const file of files) {
    const target = join(workspace, file.path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, file.newContent, "utf8");
  }
}

function splitDiffFiles(patch) {
  const chunks = patch.split(/^diff --git /m).filter(Boolean);
  const out = [];
  for (const chunk of chunks) {
    const text = chunk.startsWith("a/") || chunk.startsWith("b/") ? `diff --git ${chunk}` : chunk;
    const pathMatch = text.match(/\+\+\+ [ab]\/(.+)/);
    if (!pathMatch) continue;
    const path = pathMatch[1].trim();
    const isNew = /new file mode/.test(text) || /--- \/dev\/null/.test(text);
    const lines = text.split(/\r?\n/);
    const newLines = [];
    let inHunk = false;
    for (const line of lines) {
      if (line.startsWith("@@")) {
        inHunk = true;
        continue;
      }
      if (!inHunk) continue;
      if (line.startsWith("+") && !line.startsWith("+++")) newLines.push(line.slice(1));
      else if (line.startsWith("-") && !line.startsWith("---")) continue;
      else if (line.startsWith("\\")) continue;
      else newLines.push(line.startsWith(" ") ? line.slice(1) : line);
    }
    out.push({ path, isNew, newContent: `${newLines.join("\n")}\n` });
  }
  return out;
}
