import { useState } from "react";

const COMMIT_TYPES = {
  feat: "Features",
  fix: "Bug Fixes",
  perf: "Performance Improvements",
  docs: "Other Changes",
  style: "Other Changes",
  refactor: "Other Changes",
  test: "Other Changes",
  build: "Other Changes",
  ci: "Other Changes",
  chore: "Other Changes",
  revert: "Other Changes",
};

const CATEGORY_ORDER = [
  "Breaking Changes",
  "Features",
  "Bug Fixes",
  "Performance Improvements",
  "Other Changes",
];

const styles = {
  card: {
    padding: 20,
    border: "1px solid #e2e8f0",
    borderRadius: 12,
    background: "#fff",
  },
  label: {
    display: "block",
    marginBottom: 7,
    color: "#334155",
    fontSize: 13,
    fontWeight: 600,
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "10px 12px",
    border: "1px solid #cbd5e1",
    borderRadius: 8,
    color: "#172033",
    fontSize: 14,
  },
};

function parseVersion(value) {
  const match = value
    .trim()
    .replace(/^v/, "")
    .match(/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/);

  if (!match) {
    throw new Error(
      "Enter a valid semantic version in MAJOR.MINOR.PATCH format.",
    );
  }

  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
  };
}

function formatVersion(version) {
  return `${version.major}.${version.minor}.${version.patch}`;
}

function parseCommits(input) {
  const rawBlocks = input
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean);

  const blocks = [];

  for (const block of rawBlocks) {
    const isBreakingFooter = /^BREAKING(?: CHANGE|-CHANGE):\s*\S/im.test(block);

    if (isBreakingFooter && blocks.length > 0) {
      blocks[blocks.length - 1] += `\n${block}`;
    } else {
      blocks.push(block);
    }
  }

  const commits = [];

  for (const block of blocks) {
    const lines = block.split(/\r?\n/);
    const header = lines[0].trim();

    const match = header.match(/^([a-z]+)(?:\(([^()\s]+)\))?(!)?:\s+(.+)$/);

    if (!match) continue;

    const [, type, scope, breakingMarker, description] = match;

    if (!Object.hasOwn(COMMIT_TYPES, type)) continue;

    const body = lines.slice(1).join("\n");

    const breakingFooter = /^BREAKING(?: CHANGE|-CHANGE):\s*\S/im.test(body);

    commits.push({
      type,
      scope: scope || "",
      description: description.trim(),
      breaking: Boolean(breakingMarker || breakingFooter),
    });
  }

  return commits;
}
function recommendRelease(currentVersion, commits) {
  const breaking = commits.some((commit) => commit.breaking);
  const feature = commits.some((commit) => commit.type === "feat");
  const patch = commits.some(
    (commit) => commit.type === "fix" || commit.type === "perf",
  );

  const next = { ...currentVersion };
  let increment = "none";

  if (breaking) {
    next.major += 1;
    next.minor = 0;
    next.patch = 0;
    increment = "major";
  } else if (feature) {
    next.minor += 1;
    next.patch = 0;
    increment = "minor";
  } else if (patch) {
    next.patch += 1;
    increment = "patch";
  }

  return { next, increment };
}

function groupReleaseNotes(commits) {
  const groups = Object.fromEntries(
    CATEGORY_ORDER.map((category) => [category, []]),
  );

  for (const commit of commits) {
    let category;

    if (commit.breaking) {
      category = "Breaking Changes";
    } else {
      category = COMMIT_TYPES[commit.type];
    }

    groups[category].push(commit);
  }

  return CATEGORY_ORDER.filter((category) => groups[category].length > 0).map(
    (category) => ({
      category,
      commits: groups[category],
    }),
  );
}

export function App() {
  const [currentVersion, setCurrentVersion] = useState("1.4.2");
  const [commitInput, setCommitInput] = useState(
    [
      "feat(auth): add OAuth login",
      "",
      "fix(api): handle expired sessions",
      "",
      "perf(search): optimize result filtering",
      "",
      "docs: update installation guide",
    ].join("\n"),
  );
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  function handleAnalyze() {
    setError("");
    setResult(null);

    try {
      const parsedVersion = parseVersion(currentVersion);
      const commits = parseCommits(commitInput);

      if (commits.length === 0) {
        throw new Error(
          "No valid Conventional Commits found. Check the commit headers and try again.",
        );
      }

      const recommendation = recommendRelease(parsedVersion, commits);

      setResult({
        current: formatVersion(parsedVersion),
        next: formatVersion(recommendation.next),
        increment: recommendation.increment,
        count: commits.length,
        groups: groupReleaseNotes(commits),
      });
    } catch (err) {
      setError(err.message || "Unable to analyze these commits.");
    }
  }

  return (
    <main
      data-testid="semantic-release-planner"
      style={{
        maxWidth: 850,
        margin: "32px auto",
        padding: 24,
        background: "#f8fafc",
        color: "#172033",
        fontFamily: "Inter, system-ui, sans-serif",
      }}
    >
      <header style={{ marginBottom: 24 }}>
        <p
          style={{
            margin: "0 0 6px",
            color: "#64748b",
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: 1,
            textTransform: "uppercase",
          }}
        >
          Release tooling
        </p>
        <h1 style={{ margin: 0, fontSize: 28 }}>Semantic Release Planner</h1>
        <p style={{ color: "#64748b" }}>
          Analyze Conventional Commits and prepare your next release.
        </p>
      </header>

      <section style={{ ...styles.card, marginBottom: 18 }}>
        <h2 style={{ marginTop: 0, fontSize: 18 }}>Release configuration</h2>

        <div style={{ marginBottom: 16 }}>
          <label htmlFor="current-version" style={styles.label}>
            Current version
          </label>
          <input
            id="current-version"
            data-testid="current-version"
            value={currentVersion}
            onChange={(event) => setCurrentVersion(event.target.value)}
            placeholder="1.4.2"
            style={styles.input}
          />
        </div>

        <div style={{ marginBottom: 16 }}>
          <label htmlFor="commit-input" style={styles.label}>
            Commits
          </label>
          <textarea
            id="commit-input"
            data-testid="commit-input"
            value={commitInput}
            onChange={(event) => setCommitInput(event.target.value)}
            rows={9}
            placeholder={
              "feat(auth): add OAuth login\n\nfix(api): handle expired sessions"
            }
            style={{
              ...styles.input,
              resize: "vertical",
              fontFamily: "monospace",
              lineHeight: 1.6,
            }}
          />
          <p style={{ color: "#64748b", fontSize: 12, marginBottom: 0 }}>
            Separate commits with a blank line. Use Conventional Commit headers.
          </p>
        </div>

        <button
          type="button"
          data-testid="analyze-release"
          onClick={handleAnalyze}
          style={{
            padding: "11px 16px",
            border: 0,
            borderRadius: 8,
            background: "#1d4ed8",
            color: "#fff",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Analyze commits
        </button>

        {error && (
          <p
            data-testid="release-error"
            role="alert"
            style={{ color: "#b91c1c", marginBottom: 0 }}
          >
            {error}
          </p>
        )}
      </section>

      {result && (
        <div style={{ display: "grid", gap: 18 }}>
          <section style={styles.card}>
            <h2 style={{ marginTop: 0, fontSize: 18 }}>
              Version recommendation
            </h2>

            <div
              data-testid="recommended-version"
              style={{
                display: "flex",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 10,
                fontSize: 24,
                fontWeight: 700,
              }}
            >
              <span style={{ color: "#64748b" }}>{result.current}</span>
              <span aria-hidden="true" style={{ color: "#94a3b8" }}>
                →
              </span>
              <span style={{ color: "#15803d" }}>{result.next}</span>
            </div>

            <p
              data-testid="version-increment"
              style={{ marginBottom: 0, color: "#475569" }}
            >
              Recommended increment: <strong>{result.increment}</strong>
            </p>

            <p
              data-testid="recognized-commit-count"
              style={{ marginBottom: 0, color: "#64748b", fontSize: 13 }}
            >
              {result.count} recognized{" "}
              {result.count === 1 ? "commit" : "commits"}
            </p>

            {result.increment === "none" && (
              <p
                data-testid="no-release"
                role="status"
                style={{
                  marginBottom: 0,
                  color: "#475569",
                  fontSize: 14,
                }}
              >
                No version increment is required for these commits.
              </p>
            )}
          </section>

          <section data-testid="release-notes" style={styles.card}>
            <h2 style={{ marginTop: 0, fontSize: 18 }}>Release notes</h2>

            {result.groups.map((group) => (
              <div
                data-testid="release-category"
                key={group.category}
                style={{ marginTop: 18 }}
              >
                <h3
                  style={{
                    margin: "0 0 9px",
                    fontSize: 15,
                    color: "#334155",
                  }}
                >
                  {group.category}
                </h3>

                <ul style={{ margin: 0, paddingLeft: 22 }}>
                  {group.commits.map((commit, index) => (
                    <li
                      data-testid="release-commit"
                      key={`${commit.type}-${commit.scope}-${commit.description}-${index}`}
                      style={{
                        marginBottom: 8,
                        color: "#475569",
                        lineHeight: 1.5,
                      }}
                    >
                      {commit.scope && (
                        <strong style={{ color: "#172033" }}>
                          {commit.scope}:{" "}
                        </strong>
                      )}
                      {commit.description}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        </div>
      )}
    </main>
  );
}
