import { spawn } from "node:child_process";
import { getFreePort } from "../shared/ports.js";
import { stopChild } from "../shared/process-tree.js";

/**
 * @param {object} check
 * @param {string} cwd
 * @param {{ suite?: object }} [context]
 */
export async function runHttpCheck(check, cwd, context = {}) {
  const suite = context.suite;
  const useSuite = !check.start && suite?.started && suite.baseUrl;

  if (!check.start && !useSuite) {
    return {
      passed: false,
      details: "http check requires start: or an active suite start",
    };
  }

  if (useSuite) {
    return runHttpRequests(check, suite.baseUrl, check.timeoutMs ?? 15000, suite);
  }

  const port = await getFreePort();
  let sidecarPort;
  let sidecarChild;
  const startEnv = { ...(check.start.env ?? {}) };

  if (check.sidecar?.command) {
    sidecarPort = await getFreePort();
    const portEnvName = check.sidecar.portEnv ?? "SIDECAR_PORT";
    startEnv[portEnvName] = String(sidecarPort);
    for (const [key, value] of Object.entries(startEnv)) {
      startEnv[key] = String(value)
        .replaceAll("{sidecarPort}", String(sidecarPort))
        .replaceAll("{port}", String(port));
    }
    sidecarChild = spawn(check.sidecar.command, {
      cwd,
      env: {
        ...process.env,
        PORT: String(sidecarPort),
        ...(check.sidecar.env ?? {}),
      },
      shell: true,
      detached: process.platform !== "win32",
      stdio: ["ignore", "pipe", "pipe"],
    });
  }

  const command = check.start.command
    .replaceAll("{port}", String(port))
    .replaceAll("{sidecarPort}", sidecarPort != null ? String(sidecarPort) : "");
  const child = spawn(command, {
    cwd,
    env: { ...process.env, PORT: String(port), ...startEnv },
    shell: true,
    detached: process.platform !== "win32",
    stdio: ["ignore", "pipe", "pipe"],
  });
  let logs = "";
  child.stdout.on("data", (chunk) => {
    logs += chunk;
  });
  child.stderr.on("data", (chunk) => {
    logs += chunk;
  });

  const baseUrl = `http://127.0.0.1:${port}`;
  const timeoutMs = check.timeoutMs ?? 15000;

  try {
    // Warm-up: first request retries until ready
    return await runHttpRequests(check, baseUrl, timeoutMs, suite);
  } catch (error) {
    return { passed: false, details: `${error.message}; server output: ${logs.slice(0, 500)}` };
  } finally {
    stopChild(child);
    if (sidecarChild) stopChild(sidecarChild);
  }
}

async function runHttpRequests(check, baseUrl, timeoutMs, suite) {
  const steps = normalizeHttpSteps(check);
  const summaries = [];
  const failures = [];
  const saved = suite?.saved ?? {};

  for (const [index, step] of steps.entries()) {
    const prepared = applySaved(step, saved);
    const response = await requestWithRetry(baseUrl, prepared, timeoutMs);
    const bodyText = await response.text();
    let json;
    try {
      json = JSON.parse(bodyText);
    } catch {
      json = undefined;
    }

    const expect = prepared.expect ?? {};
    const label = `${prepared.method ?? "GET"} ${prepared.path}`;
    summaries.push(`${label} -> ${response.status}`);

    if (expect.status !== undefined && response.status !== expect.status) {
      failures.push(
        `step ${index + 1} ${label}: expected status ${expect.status}, got ${response.status}`,
      );
    }
    if (expect.bodyContains && !bodyText.includes(expect.bodyContains)) {
      failures.push(
        `step ${index + 1} ${label}: body did not contain ${JSON.stringify(expect.bodyContains)}`,
      );
    }
    if (expect.jsonType && jsonType(json) !== expect.jsonType) {
      failures.push(
        `step ${index + 1} ${label}: expected JSON type ${expect.jsonType}, got ${jsonType(json)}`,
      );
    }
    if (expect.jsonSubset && !isSubset(expect.jsonSubset, json)) {
      failures.push(`step ${index + 1} ${label}: JSON body did not contain expected subset`);
    }
    if (expect.jsonEquals !== undefined) {
      if (JSON.stringify(json) !== JSON.stringify(expect.jsonEquals)) {
        failures.push(`step ${index + 1} ${label}: JSON body did not equal expected value`);
      }
    }
    for (const path of expect.jsonPaths ?? []) {
      if (readPath(json, path) === undefined) {
        failures.push(`step ${index + 1} ${label}: missing JSON path ${path}`);
      }
    }
    if (expect.headers && typeof expect.headers === "object") {
      for (const [name, value] of Object.entries(expect.headers)) {
        const actual = response.headers.get(name);
        if (actual == null) {
          failures.push(`step ${index + 1} ${label}: missing header ${name}`);
        } else if (String(actual).toLowerCase() !== String(value).toLowerCase()) {
          failures.push(
            `step ${index + 1} ${label}: header ${name} expected ${JSON.stringify(value)}, got ${JSON.stringify(actual)}`,
          );
        }
      }
    }
    if (expect.headerContains && typeof expect.headerContains === "object") {
      for (const [name, value] of Object.entries(expect.headerContains)) {
        const actual = response.headers.get(name) ?? "";
        if (!String(actual).includes(String(value))) {
          failures.push(
            `step ${index + 1} ${label}: header ${name} did not contain ${JSON.stringify(value)}`,
          );
        }
      }
    }

    if (prepared.save && typeof prepared.save === "object") {
      for (const [name, path] of Object.entries(prepared.save)) {
        const value = path === "" || path === "." ? json : readPath(json, String(path));
        if (value === undefined) {
          failures.push(`step ${index + 1} ${label}: could not save ${name} from ${path}`);
        } else {
          saved[name] = value;
          suite?.save?.(name, value);
        }
      }
    }
  }

  return {
    passed: failures.length === 0,
    details: failures.length ? failures.join("; ") : summaries.join(" | "),
  };
}

function applySaved(step, saved) {
  return {
    ...step,
    path: interpolateSaved(step.path, saved),
    json: interpolateSaved(step.json, saved),
    headers: interpolateSaved(step.headers, saved),
  };
}

function interpolateSaved(value, saved) {
  if (typeof value === "string") {
    return value.replace(/\{\{\s*([A-Za-z0-9_]+)\s*\}\}|\{([A-Za-z0-9_]+)\}/g, (all, a, b) => {
      const key = a ?? b;
      return saved[key] != null ? String(saved[key]) : all;
    });
  }
  if (Array.isArray(value)) return value.map((item) => interpolateSaved(item, saved));
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, interpolateSaved(item, saved)]),
    );
  }
  return value;
}

function normalizeHttpSteps(check) {
  if (Array.isArray(check.requests) && check.requests.length > 0) {
    return check.requests.map((step) => ({
      ...step,
      expect: step.expect ?? {},
    }));
  }
  return [
    {
      ...(check.request ?? {}),
      expect: check.expect ?? {},
    },
  ];
}

async function requestWithRetry(baseUrl, request, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  let lastError;
  while (Date.now() < deadline) {
    try {
      const headers = { ...(request.headers ?? {}) };
      let body;
      if (request.json !== undefined) {
        headers["content-type"] ??= "application/json";
        body = JSON.stringify(request.json);
      }
      return await fetch(`${baseUrl}${request.path}`, {
        method: request.method ?? "GET",
        headers,
        body,
        signal: AbortSignal.timeout(Math.min(3000, Math.max(1, deadline - Date.now()))),
      });
    } catch (error) {
      lastError = error;
      await new Promise((r) => setTimeout(r, 150));
    }
  }
  throw new Error(`server did not become ready: ${lastError?.message ?? "timeout"}`);
}

function isSubset(expected, actual) {
  if (expected === actual) return true;
  if (!expected || !actual || typeof expected !== "object" || typeof actual !== "object") return false;
  if (Array.isArray(expected)) {
    return Array.isArray(actual) && expected.every((value, index) => isSubset(value, actual[index]));
  }
  return Object.entries(expected).every(([key, value]) => isSubset(value, actual[key]));
}

function readPath(value, path) {
  return path.split(".").filter(Boolean).reduce((current, key) => current?.[key], value);
}

function jsonType(value) {
  if (Array.isArray(value)) return "array";
  if (value === null) return "null";
  return typeof value;
}

export { getFreePort };
