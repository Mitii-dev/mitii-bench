#!/usr/bin/env node
/**
 * Detect mitii-bench test cases touched by a list of changed file paths.
 *
 * Reads newline-separated repo-relative paths from stdin (e.g. `git diff --name-only`)
 * and walks up from each path under `cases/` to locate its enclosing `task.yaml`.
 *
 * Prints JSON to stdout:
 *   { "cases": [{ "id": "...", "taskFile": "cases/..." }], "needsBrowser": boolean }
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const BROWSER_CHECK_RE = /^\s*(?:-\s*)?(?:browser|a11y|visual|screenshot)\s*:/m;
const ID_RE = /^\s*id\s*:\s*(?:"([^"]+)"|'([^']+)'|([^\s#]+))/m;

function findEnclosingTaskYaml(repoRoot, relPath) {
  const normalized = relPath.replaceAll('\\', '/').replace(/^\.\//, '').trim();
  if (!normalized || !normalized.startsWith('cases/') || normalized.startsWith('cases/legacy/')) {
    return null;
  }

  let dir = dirname(normalized);

  while (dir && dir !== '.' && dir.startsWith('cases')) {
    const candidateRel = `${dir}/task.yaml`;
    if (existsSync(join(repoRoot, candidateRel))) {
      return candidateRel;
    }
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return null;
}

function parseTaskId(yamlText) {
  const match = yamlText.match(ID_RE);
  if (!match) return null;
  return (match[1] ?? match[2] ?? match[3] ?? '').trim() || null;
}

export function resolveChangedCases(repoRoot, changedPaths) {
  const seenFiles = new Set();
  const cases = [];
  let needsBrowser = false;

  for (const relPath of changedPaths) {
    const taskFile = findEnclosingTaskYaml(repoRoot, relPath);
    if (!taskFile || seenFiles.has(taskFile)) continue;
    seenFiles.add(taskFile);

    const yamlText = readFileSync(join(repoRoot, taskFile), 'utf8');
    const id = parseTaskId(yamlText);
    if (!id) {
      throw new Error(`Missing \`id\` field in ${taskFile}`);
    }
    if (BROWSER_CHECK_RE.test(yamlText)) {
      needsBrowser = true;
    }
    cases.push({ id, taskFile });
  }

  cases.sort((a, b) => a.id.localeCompare(b.id));
  return { cases, needsBrowser };
}

const isCli =
  process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname);

if (isCli) {
  const stdin = readFileSync(0, 'utf8');
  const paths = stdin.split(/\r?\n/).filter(Boolean);
  const result = resolveChangedCases(process.cwd(), paths);
  process.stdout.write(`${JSON.stringify(result)}\n`);
}
