import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { discoverProjects, discoverTasks } from "./loader.js";
import { catalogDir, catalogPath, repoRoot } from "./paths.js";
import { versionFromCaseCount } from "./version.js";

/**
 * Derive framework / topic from nested path:
 *   cases/js/tasks/frontend/react/forms/login-form → { framework: react, topic: forms }
 *   cases/js/tasks/backend/node/http/… → { framework: node, topic: http }
 */
export function pathMeta(relativeDir = "") {
  const parts = relativeDir.replace(/\\/g, "/").split("/").filter(Boolean);
  // …/tasks/{category}/{framework}/{topic}/{slug}
  const tasksIdx = parts.indexOf("tasks");
  if (tasksIdx >= 0 && parts.length >= tasksIdx + 5) {
    return {
      categoryFolder: parts[tasksIdx + 1] ?? null,
      framework: parts[tasksIdx + 2] ?? null,
      topic: parts[tasksIdx + 3] ?? null,
      slug: parts[tasksIdx + 4] ?? null,
    };
  }
  return { categoryFolder: null, framework: null, topic: null, slug: parts.at(-1) ?? null };
}

function readmeSummary(caseDir) {
  const candidates = ["README.md", "readme.md"];
  for (const name of candidates) {
    const p = join(caseDir, name);
    if (!existsSync(p)) continue;
    const text = readFileSync(p, "utf8").trim();
    if (!text) return null;
    // Skip a leading # title line, take the next non-empty paragraph / Goal body
    const lines = text.split(/\r?\n/);
    const body = [];
    let started = false;
    for (const line of lines) {
      if (!started) {
        if (line.startsWith("#")) continue;
        if (!line.trim()) continue;
        started = true;
      }
      if (started && !line.trim() && body.length) break;
      if (line.startsWith("## ") && body.length) break;
      if (line.startsWith("#")) continue;
      body.push(line.trim());
    }
    const summary = body.join(" ").replace(/\s+/g, " ").trim();
    return summary || null;
  }
  return null;
}

function syncRootPackageVersion(root, version) {
  const pkgPath = join(root, "package.json");
  if (!existsSync(pkgPath)) return false;
  const raw = readFileSync(pkgPath, "utf8");
  const pkg = JSON.parse(raw);
  if (pkg.version === version) return false;
  pkg.version = version;
  writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`);
  return true;
}

/** Build catalog object from the live case tree (no hardcoded list). */
export function collectCatalog(root = repoRoot()) {
  const all = discoverTasks(root);
  const tasks = all.filter((t) => !t.error);
  const errors = all.filter((t) => t.error);
  const projects = discoverProjects(root);
  const version = versionFromCaseCount(tasks.length);

  return {
    schemaVersion: 4,
    version,
    caseCount: tasks.length,
    generatedAt: new Date().toISOString(),
    generatedBy: "pnpm run:catalog",
    count: tasks.length,
    tasks: tasks.map((t) => {
      const meta = pathMeta(t.relativeDir);
      return {
        id: t.id,
        runId: t.runId,
        title: t.title,
        ecosystem: t.ecosystem,
        starter: t.starter,
        base: t.starter,
        family: t.family,
        packages: t.packages ?? [],
        difficulty: t.difficulty,
        category: t.category,
        language: t.language,
        tags: t.tags,
        path: t.relativeDir,
        framework: meta.framework,
        topic: meta.topic,
        slug: meta.slug,
        summary: readmeSummary(t.caseDir),
      };
    }),
    projects: projects.map((p) => ({
      projectId: p.projectId,
      ecosystem: p.ecosystem,
      title: p.title,
      steps: p.steps.length,
      path: p.relativeDir,
    })),
    errors: errors.map((e) => ({ path: e.relativeDir, error: e.error })),
  };
}

/**
 * Discover cases from folder structure + task.yaml (+ README summary),
 * write `.generated/catalog/`, and sync root package.json version to case count.
 */
export function buildCatalog(root = repoRoot(), options = {}) {
  const catalog = collectCatalog(root);
  const outDir = catalogDir(root);
  mkdirSync(outDir, { recursive: true });
  const out = catalogPath(root);
  writeFileSync(out, `${JSON.stringify(catalog, null, 2)}\n`);

  const bumped = options.syncVersion !== false ? syncRootPackageVersion(root, catalog.version) : false;
  return { ...catalog, outPath: out, versionSynced: bumped };
}
