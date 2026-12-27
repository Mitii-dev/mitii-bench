#!/usr/bin/env node
import { discoverProjects, discoverTasks } from "./loader.js";
import { buildCatalog } from "./catalog.js";
import { CASE_NEW_HELP, caseNew } from "./case-new.js";
import { generateCasesBrowser, openCasesBrowser } from "./cases-browser.js";
import { importSolidBenchmark } from "./import-solid.js";
import { dryRunTask, runProject, runTask, validateAll } from "./runner.js";
import { runPreflight } from "./preflight.js";
import { repoRoot } from "./paths.js";

const args = process.argv.slice(2);
const command = args[0];
const flags = parseFlags(args.slice(1));

async function main() {
  if (flags.mitiiBin) process.env.MITII_BIN = String(flags.mitiiBin);

  switch (command) {
    case "case:validate":
    case "validate": {
      const result = await validateAll();
      const catalog = buildCatalog();
      const browserPath = generateCasesBrowser(undefined, catalog);
      if (!result.ok) {
        console.error(`Validation failed (${result.errors.length} errors):`);
        for (const e of result.errors) console.error(`  - ${e.path}: ${e.error}`);
        process.exit(1);
      }
      console.log(
        `OK — ${result.count} cases validated; catalog v${catalog.version} + ${browserPath}`,
      );
      break;
    }
    case "catalog":
    case "run:catalog": {
      const catalog = buildCatalog();
      const browserPath = generateCasesBrowser(undefined, catalog);
      const syncNote = catalog.versionSynced ? ` (package.json → ${catalog.version})` : "";
      console.log(
        `Catalog v${catalog.version} · ${catalog.count} cases → ${catalog.outPath}${syncNote}`,
      );
      console.log(`Browser → ${browserPath}`);
      break;
    }
    case "cases": {
      if (flags.open) {
        const path = openCasesBrowser();
        console.log(`Opened ${path}`);
      } else if (
        flags.search ||
        flags.base ||
        flags.starter ||
        flags.family ||
        flags.package ||
        flags.ecosystem ||
        flags.tag ||
        flags.difficulty
      ) {
        const tasks = discoverTasks(repoRoot(), {
          search: flags.search,
          base: flags.base || flags.starter,
          starter: flags.starter || flags.base,
          family: flags.family,
          package: flags.package,
          ecosystem: flags.ecosystem,
          tag: flags.tag,
          difficulty: flags.difficulty,
        });
        for (const t of tasks.filter((x) => !x.error)) {
          console.log(
            `${t.runId}\t${t.ecosystem}\t${t.family}\t${t.starter}\t${t.title}`,
          );
        }
      } else {
        const path = generateCasesBrowser();
        console.log(`Wrote ${path}`);
      }
      break;
    }
    case "case:new": {
      if (flags.help || flags.h) {
        console.log(CASE_NEW_HELP);
        break;
      }
      const created = await caseNew({
        nonInteractive: Boolean(flags.yes || flags.nonInteractive),
        stdinIsTTY: Boolean(process.stdin.isTTY),
        ecosystem: flags.ecosystem,
        category: flags.category,
        family: flags.family,
        slug: flags.slug,
        starter: flags.starter || flags.base || flags.fixture,
        topic: flags.topic,
        difficulty: flags.difficulty,
        title: flags.title,
        prompt: flags.prompt,
        id: flags.id,
      });
      console.log(created.message);
      break;
    }
    case "case:dry-run": {
      const id = flags._[0] || flags.id;
      if (!id) {
        console.error("Usage: case:dry-run <task-id>");
        process.exit(1);
      }
      const report = await dryRunTask(id, { keep: flags.keep !== false });
      printReport(report);
      process.exit(report.passed ? 0 : 1);
      break;
    }
    case "project:dry-run":
    case "bench":
    case "run": {
      const projectId =
        command === "project:dry-run" ? flags._[0] || flags.project : flags.project;
      if (command === "project:dry-run" && !projectId) {
        console.error("Usage: project:dry-run <project-id> [--stepFrom N] [--stepTo N]");
        process.exit(1);
      }
      if (projectId) {
        const report = await runProject(projectId, {
          dryRun: command === "project:dry-run" || Boolean(flags.dryRun),
          stepFrom: flags.stepFrom ? Number(flags.stepFrom) : undefined,
          stepTo: flags.stepTo ? Number(flags.stepTo) : undefined,
          allowSolutionFallback: Boolean(flags.allowSolutionFallback),
          continueOnFail: Boolean(flags.continueOnFail),
        });
        if (flags.json) console.log(JSON.stringify(report, null, 2));
        else printProjectReport(report);
        process.exit(report.passed ? 0 : 1);
      }
      const id = flags._[0] || flags.id;
      const filter = {
        category: flags.category,
        tag: flags.tag,
        fixture: flags.fixture,
        base: flags.base || flags.starter,
        starter: flags.starter || flags.base,
        family: flags.family,
        package: flags.package,
        ecosystem: flags.ecosystem,
        difficulty: flags.difficulty,
      };
      if (!id) {
        const tasks = discoverTasks(repoRoot(), filter).filter((t) => !t.error);
        let failed = 0;
        for (const t of tasks) {
          const report = flags.dryRun
            ? await dryRunTask(t.runId, { keep: false })
            : await runTask(t.runId, { skipAgent: Boolean(flags.skipAgent) });
          console.log(`${report.passed ? "PASS" : "FAIL"} ${t.runId}`);
          if (!report.passed) failed += 1;
        }
        process.exit(failed ? 1 : 0);
      }
      const report = flags.dryRun
        ? await dryRunTask(id)
        : await runTask(id, { skipAgent: Boolean(flags.skipAgent) });
      printReport(report);
      process.exit(report.passed ? 0 : 1);
      break;
    }
    case "projects": {
      for (const p of discoverProjects(repoRoot())) {
        console.log(`${p.projectId}\t${p.steps.length} steps\t${p.relativeDir}`);
      }
      break;
    }
    case "import:solid": {
      const result = importSolidBenchmark({
        from: flags.from,
        suite: flags.suite,
        limit: flags.limit ? Number(flags.limit) : Infinity,
        dryRun: Boolean(flags.dryRun),
        root: repoRoot(),
      });
      console.log(
        `${result.dryRun ? "Would import" : "Imported"} ${result.count} cases` +
          (flags.from ? ` from ${flags.from}` : ""),
      );
      for (const item of result.imported.slice(0, 20)) {
        console.log(`  ${item.id} -> ${item.outDir}`);
      }
      if (result.imported.length > 20) console.log(`  … +${result.imported.length - 20} more`);
      break;
    }
    case "preflight":
    case "bench:preflight": {
      const result = await runPreflight({
        mitiiBin: flags.mitiiBin || undefined,
        strict: Boolean(flags.strict),
      });
      console.log(`Mitii bin: ${result.bin ?? "(not found)"}`);
      for (const step of result.steps) {
        const mark = step.ok ? "✓" : step.soft ? "!" : "✗";
        const label = step.ok ? step.name : step.soft ? `${step.name} (advisory)` : step.name;
        console.log(
          `  ${mark} ${label}${step.details ? `\n    ${String(step.details).split("\n").join("\n    ")}` : ""}`,
        );
      }
      if (!result.ok) {
        console.error(
          "\nPreflight failed. Set MITII_BIN, run `mitii setup --provider <id> --yes --global`, then retry.",
        );
        process.exit(1);
      }
      console.log("\nPreflight OK — safe to run `pnpm bench …` (agent).");
      break;
    }
    case "help":
    case undefined:
      printHelp();
      break;
    default:
      console.error(`Unknown command: ${command}`);
      printHelp();
      process.exit(1);
  }
}

function printReport(report) {
  console.log(
    `${report.passed ? "PASS" : "FAIL"} ${report.id}${report.starter ? ` [${report.starter}]` : ""} (${report.mode})`,
  );
  if (Array.isArray(report.steps) && report.steps.length > 0) {
    for (const s of report.steps) {
      console.log(`  [${s.passed ? "PASS" : "FAIL"}] step: ${s.id}`);
      for (const c of s.checks ?? []) {
        console.log(
          `    ${c.passed ? "✓" : "✗"} ${c.type}${c.details ? `: ${String(c.details).slice(0, 120)}` : ""}`,
        );
      }
    }
  } else {
    for (const c of report.checks ?? []) {
      console.log(
        `  ${c.passed ? "✓" : "✗"} ${c.type}${c.details ? `: ${String(c.details).slice(0, 120)}` : ""}`,
      );
    }
  }
  if (report.workspace) console.log(`workspace: ${report.workspace}`);
}

function printProjectReport(report) {
  console.log(
    `${report.passed ? "PASS" : "FAIL"} project ${report.projectId} (${report.mode}, steps ${report.range.from}..${report.range.to})`,
  );
  for (const s of report.steps) {
    const own = s.checks.filter((c) => !c.regressionFrom);
    const regressions = s.checks.filter((c) => c.regressionFrom);
    const agent =
      s.agent && !s.agent.skipped
        ? ` — agent exit ${s.agent.exitCode}, ${((s.agent.durationMs ?? 0) / 1000).toFixed(1)}s${s.agent.totalTokens ? `, ${s.agent.totalTokens} tokens` : ""}`
        : "";
    console.log(`  [${s.passed ? "PASS" : "FAIL"}] ${String(s.step).padStart(2, "0")} ${s.id}${agent}`);
    for (const c of own) {
      console.log(
        `      ${c.passed ? "✓" : "✗"} ${c.type}${c.details && !c.passed ? `: ${String(c.details).slice(0, 160)}` : ""}`,
      );
    }
    if (regressions.length > 0) {
      const failed = regressions.filter((c) => !c.passed);
      console.log(
        `      ${failed.length === 0 ? "✓" : "✗"} regression: ${regressions.length - failed.length}/${regressions.length} earlier-step checks pass`,
      );
      for (const c of failed) {
        console.log(
          `        ✗ ${c.regressionFrom} ${c.type}${c.details ? `: ${String(c.details).slice(0, 160)}` : ""}`,
        );
      }
    }
  }
  const ran = report.steps.length;
  const total = report.range.to - report.range.from + 1;
  if (ran < total) console.log(`  stopped after ${ran}/${total} steps (use --continueOnFail to keep going)`);
  console.log(`workspace: ${report.workspace}`);
}

function printHelp() {
  console.log(`mitii-bench CLI

Commands:
  case:validate              Validate all task.yaml + write catalog
  case:new                   Interactive wizard (or flags)
  case:dry-run <id>          Apply seed + solution + checks (no LLM)
  cases [--open] [--search=] Browse / search cases
  preflight                  Check Mitii bin + setup + doctor (no LLM)
  bench [--dry-run] [id]     Run agent or dry-run filters
  bench --project=<id>       Cumulative project run (agent builds every step)
  project:dry-run <id>       Project with reference solutions (no LLM)
                             --step-from=N --step-to=N --continue-on-fail --json
  projects                   List project suites
  catalog | run:catalog      Generate .generated/catalog from case folders
  import:solid --from=<path> Import solid-benchmark JSONL

Filters:
  --ecosystem=js             Language folder: js|python|…
  --starter=react-js         Only this starter
  --family=frontend          frontend|api|fullstack|repair|migration|project
  --package=mui              Cases declaring packages: [mui]
  --category= --tag= --difficulty=

Flags:
  --mitii-bin=<path>         Override Mitii CLI (else MITII_BIN / PATH / config)
  --slug= --topic=widgets --prompt= --title= --id= --yes
  --from= --suite= --limit= --dry-run --keep
  --stepFrom= --stepTo= --allow-solution-fallback

Catalog is never committed. Generate from the live case tree:
  pnpm run:catalog
Version = case count in base-100 (98→0.0.98, 100→0.1.0, 10000→1.0.0).
`);
}

function parseFlags(argv) {
  const flags = { _: [] };
  for (const arg of argv) {
    if (arg.startsWith("--")) {
      const [key, ...rest] = arg.slice(2).split("=");
      const value = rest.length ? rest.join("=") : true;
      flags[camel(key)] = value === "false" ? false : value;
    } else {
      flags._.push(arg);
    }
  }
  return flags;
}

function camel(key) {
  return key.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
