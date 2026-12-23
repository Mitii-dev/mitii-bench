import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import { createInterface } from "node:readline";
import { join } from "node:path";
import { listStarters } from "./loader.js";
import { repoRoot, casesDir } from "./paths.js";

const FAMILY_DEFAULT_STARTERS = {
  frontend: "react-js",
  api: "node",
  fullstack: "node",
  repair: "ts-lib",
  migration: "next-js",
  project: "node",
  backend: "node",
};

const FRONTEND_TOPICS = [
  "a11y",
  "data",
  "ecosystem",
  "forms",
  "hooks",
  "patterns",
  "routing",
  "state",
  "widgets",
];

const BACKEND_TOPICS = [
  "auth",
  "core",
  "data",
  "graphql",
  "http",
  "ops",
  "queue",
  "realtime",
  "security",
  "streams",
];

/** Map starter → framework folder under frontend/ */
function frontendFramework(starter) {
  if (starter === "next-js") return "next";
  return "react";
}

/** Map starter → framework folder under backend/ */
function backendFramework(starter) {
  if (starter === "nest-js") return "nest";
  return "node";
}

/**
 * Path under cases/{eco}/tasks/:
 *   frontend → frontend/{react|next}/{topic}/{slug}
 *   backend  → backend/{node|nest}/{topic}/{slug}
 *   other    → {category}/{slug}
 */
function resolveCaseDir({ root, eco, category, starter, topic, slug }) {
  const base = join(casesDir(root), eco, "tasks");
  if (category === "frontend") {
    const framework = frontendFramework(starter);
    const bucket = topic && FRONTEND_TOPICS.includes(topic) ? topic : "widgets";
    return join(base, "frontend", framework, bucket, slug);
  }
  if (category === "backend" || category === "api") {
    const framework = backendFramework(starter);
    const bucket = topic && BACKEND_TOPICS.includes(topic) ? topic : "http";
    // Keep category folder as backend/ even when family/category is api
    return join(base, "backend", framework, bucket, slug);
  }
  return join(base, category, slug);
}

export const CASE_NEW_HELP = `pnpm case:new [flags]

Scaffold a new case folder. Asks questions only in an interactive terminal;
without a TTY (CI, agents, pipes) or with --yes it uses flags and defaults.

Flags:
  --ecosystem=js|python      Language folder (default js)
  --category=frontend|backend|api|fullstack|repair|migration
  --slug=my-new-case         Folder name (kebab-case)
  --starter=react-js         Starter project (alias --base / --fixture)
  --topic=widgets            Frontend/backend topic folder
  --difficulty=easy|medium|hard
  --title= --prompt= --id=
  --yes                      Never ask; use defaults for missing flags

Example:
  pnpm case:new --category=frontend --slug=persist-preferences --topic=state --yes`;

export async function caseNew(flags = {}) {
  const root = repoRoot();
  const ecosystem =
    flags.ecosystem ??
    (flags.lang === "python" || flags.language === "python" ? "python" : "js");
  const starters = listStarters(root, ecosystem);
  // Without a terminal (CI, agents, pipes) nobody can answer: use flags + defaults.
  const interactive =
    flags.stdinIsTTY !== false &&
    !flags.nonInteractive &&
    !flags.category &&
    !flags.slug;
  const ask = interactive ? makeAsk() : null;

  const eco =
    flags.ecosystem ??
    (ask ? await ask("Ecosystem [js/python]", ecosystem) : ecosystem);
  const category =
    flags.category ??
    (ask
      ? await ask("Category [frontend/backend/api/fullstack/repair/migration]", "frontend")
      : "frontend");
  const family =
    flags.family ??
    (["api", "fullstack", "repair", "migration", "frontend", "backend"].includes(category)
      ? category === "backend"
        ? "api"
        : category
      : "frontend");
  const slug =
    flags.slug ??
    (ask ? await ask("Slug (kebab-case)", "my-new-case") : "my-new-case");
  const suggested =
    FAMILY_DEFAULT_STARTERS[family] ??
    FAMILY_DEFAULT_STARTERS[category] ??
    starters[0] ??
    "react-js";
  const starterRaw =
    flags.starter ??
    flags.base ??
    flags.fixture ??
    (ask
      ? await ask(`Starter [${starters.join(", ")}]`, suggested)
      : suggested);
  const starter = String(starterRaw).split(",")[0].trim();

  const needsTopic = category === "frontend" || category === "backend" || category === "api";
  const defaultTopic = category === "frontend" ? "widgets" : "http";
  const topicList = category === "frontend" ? FRONTEND_TOPICS : BACKEND_TOPICS;
  const topic =
    flags.topic ??
    (needsTopic
      ? ask
        ? await ask(`Topic [${topicList.join("/")}]`, defaultTopic)
        : defaultTopic
      : null);

  const difficulty =
    flags.difficulty ??
    (ask ? await ask("Difficulty [easy/medium/hard]", "easy") : "easy");
  const title =
    flags.title ??
    (ask ? await ask("Title", slug.replace(/-/g, " ")) : slug.replace(/-/g, " "));
  const prompt =
    flags.prompt ??
    (ask
      ? await ask("Prompt (single line)", "Describe the task for the agent.")
      : "Describe the task for the agent.");

  const framework =
    category === "frontend"
      ? frontendFramework(starter)
      : category === "backend" || category === "api"
        ? backendFramework(starter)
        : null;

  const idPrefix = category === "api" ? "backend" : category;
  const id =
    flags.id ??
    (category === "frontend"
      ? `frontend-${slug}-${framework}`
      : `${idPrefix}-${slug}`);

  const caseDir = resolveCaseDir({ root, eco, category, starter, topic, slug });
  if (existsSync(join(caseDir, "task.yaml"))) {
    throw new Error(`Case already exists: ${caseDir}`);
  }

  mkdirSync(join(caseDir, "seed"), { recursive: true });
  mkdirSync(join(caseDir, "solution"), { recursive: true });
  mkdirSync(join(caseDir, "tests"), { recursive: true });

  const tags = [category === "api" ? "backend" : category];
  if (framework) tags.push(framework);
  if (topic) tags.push(topic);

  const yamlCategory = category === "api" ? "backend" : category;

  const yaml = `id: ${id}
title: ${JSON.stringify(title)}
ecosystem: ${eco}
starter: ${starter}
family: ${family}
packages: []
difficulty: ${difficulty}
category: ${yamlCategory}
language: ${eco === "python" ? "python" : "javascript"}
tags: [${tags.join(", ")}]
timeoutSec: 300
promptFile: prompt.md
readmeFile: README.md
agent:
  mode: agent
  # mode: ask | plan  → no auto workspace_changed (see docs/CHECKS.md)
checks:
  - build: true
  # - typecheck: true
  # - compile: true          # expands to labeled build + typecheck
  # Easy frontend: ui / testid / fileMatch (docs/CHECKS.md)
  # - ui:
  #     entry: "src/App.jsx"
  #     steps:
  #       - click: { role: button, name: "/open/i" }
  #       - find: { testId: widget }
  #       - visible: { testId: widget }
`;

  writeFileSync(join(caseDir, "task.yaml"), yaml);
  writeFileSync(join(caseDir, "prompt.md"), `${prompt}\n`);
  writeFileSync(
    join(caseDir, "README.md"),
    `# ${title}

## Goal

${prompt}

## Ecosystem

\`${eco}\`

## Starter

\`${starter}\`

## How we check

Recipes in \`task.yaml\` under \`checks:\` (see \`docs/CHECKS.md\`). Prefer declarative \`ui:\` / \`testid:\` / \`fileMatch:\` for easy frontend cases. Optional \`seed/\` overlays the starter before the agent; hidden \`tests/\` is injected only at check time.

## Local verify

\`\`\`bash
pnpm case:validate
pnpm case:dry-run ${id}
\`\`\`
`,
  );

  ask?.close?.();

  return {
    id,
    caseDir,
    message: `Created ${caseDir}\nNext: edit prompt.md, add checks:, optional seed/, tests/ and solution/, then:\n  pnpm case:validate\n  pnpm case:dry-run ${id}`,
  };
}

function makeAsk() {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const ask = (q, def) =>
    new Promise((resolve) => {
      rl.question(`${q}${def ? ` (${def})` : ""}: `, (answer) => {
        resolve(answer.trim() || def || "");
      });
    });
  ask.close = () => rl.close();
  return ask;
}
