import { useEffect, useRef, useState } from "react";

const INPUT_LENGTHS = [8, 12, 16, 20, 24, 28, 32, 36];
const WORKER_TIMEOUT_MS = 1200;

const styles = {
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "10px 12px",
    border: "1px solid #cbd5e1",
    borderRadius: 8,
    fontSize: 14,
    color: "#172033",
  },
  card: {
    padding: 20,
    border: "1px solid #e2e8f0",
    borderRadius: 12,
    background: "#fff",
  },
  label: {
    display: "block",
    marginBottom: 7,
    fontSize: 13,
    fontWeight: 600,
    color: "#334155",
  },
};

function inspectPattern(source) {
  const nestedQuantifier =
    /\((?:\\.|[^()])*(?:\+|\*|\{\d+(?:,\d*)?\})(?:\\.|[^()])*\)(?:\+|\*|\{)/.test(
      source,
    );

  const quantifiedAlternation =
    /\((?:\\.|[^()])*\|(?:\\.|[^()])*\)(?:\+|\*|\{)/.test(source);

  const repeatedWildcard = /(?:\.\*|\.\+)(?:[^)]*)(?:\.\*|\.\+)/.test(source);

  if (nestedQuantifier) {
    return {
      level: "High",
      reason:
        "Nested quantifiers can cause the engine to explore many combinations of backtracking paths.",
    };
  }

  if (quantifiedAlternation) {
    return {
      level: "High",
      reason:
        "A quantified alternation may contain overlapping branches, causing repeated backtracking.",
    };
  }

  if (repeatedWildcard) {
    return {
      level: "Medium",
      reason:
        "Repeated wildcard expressions can consume overlapping portions of the input and increase backtracking.",
    };
  }

  return {
    level: "Low",
    reason:
      "No common high-risk structure was detected by the basic static checks. This does not prove the pattern is safe.",
  };
}

function createWorkerSource() {
  return `
    self.onmessage = (event) => {
      const { source, flags, seed, lengths } = event.data;

      try {
        const results = [];

        for (const length of lengths) {
          const input = seed.repeat(length) + "!";
          const regex = new RegExp(source, flags);

          const start = performance.now();
          regex.test(input);
          const duration = performance.now() - start;

          results.push({
            length,
            duration: Number(duration.toFixed(3)),
          });
        }

        self.postMessage({ status: "completed", results });
      } catch (error) {
        self.postMessage({
          status: "error",
          message: error?.message || "Regex execution failed.",
        });
      }
    };
  `;
}

export function App() {
  const [pattern, setPattern] = useState("^(a+)+$");
  const [flags, setFlags] = useState("");
  const [seed, setSeed] = useState("a");
  const [patternError, setPatternError] = useState("");
  const [risk, setRisk] = useState(null);
  const [results, setResults] = useState([]);
  const [analysisError, setAnalysisError] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const workerRef = useRef(null);
  const timeoutRef = useRef(null);

  function cleanupWorker() {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
  }

  useEffect(() => {
    return () => cleanupWorker();
  }, []);

  function runAnalysis() {
    cleanupWorker();

    setResults([]);
    setAnalysisError("");
    setPatternError("");
    setRisk(null);

    let compiled;

    try {
      compiled = new RegExp(pattern, flags);
    } catch (error) {
      setPatternError(error.message || "Invalid regular expression.");
      setIsRunning(false);
      return;
    }

    if (!seed || seed.length > 8) {
      setAnalysisError("Enter a seed containing between 1 and 8 characters.");
      setIsRunning(false);
      return;
    }

    const assessment = inspectPattern(pattern);
    setRisk(assessment);

    if (typeof Worker === "undefined") {
      setAnalysisError(
        "Web Workers are not supported in this browser. Regex execution was not started.",
      );
      setIsRunning(false);
      return;
    }

    let worker;
    let workerUrl;

    try {
      const blob = new Blob([createWorkerSource()], {
        type: "text/javascript",
      });
      workerUrl = URL.createObjectURL(blob);
      worker = new Worker(workerUrl);
      workerRef.current = worker;
    } catch {
      if (workerUrl) URL.revokeObjectURL(workerUrl);

      setAnalysisError(
        "Unable to create an isolated worker. Regex execution was not started.",
      );
      setIsRunning(false);
      return;
    }

    if (workerUrl) URL.revokeObjectURL(workerUrl);

    setIsRunning(true);

    worker.onmessage = (event) => {
      cleanupWorker();
      setIsRunning(false);

      if (event.data.status === "completed") {
        setResults(event.data.results);
      } else {
        setAnalysisError(event.data.message || "Regex execution failed.");
      }
    };

    worker.onerror = () => {
      cleanupWorker();
      setIsRunning(false);
      setAnalysisError("The regex worker encountered an execution error.");
    };

    timeoutRef.current = window.setTimeout(() => {
      cleanupWorker();
      setIsRunning(false);
      setResults([
        {
          length: "—",
          duration: null,
          timedOut: true,
        },
      ]);
    }, WORKER_TIMEOUT_MS);

    worker.postMessage({
      source: pattern,
      flags,
      seed,
      lengths: INPUT_LENGTHS,
    });

    // Keep the compiled reference used for validation explicit.
    void compiled;
  }

  return (
    <main
      data-testid="regex-analyzer"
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
          Security and performance
        </p>
        <h1 style={{ margin: 0, fontSize: 28 }}>Regex Performance Analyzer</h1>
        <p style={{ color: "#64748b" }}>
          Inspect regex structures and test them against progressively larger
          adversarial inputs.
        </p>
      </header>

      <section style={{ ...styles.card, marginBottom: 16 }}>
        <h2 style={{ marginTop: 0, fontSize: 18 }}>Pattern configuration</h2>

        <label htmlFor="regex-pattern" style={styles.label}>
          Regular expression
        </label>
        <textarea
          id="regex-pattern"
          data-testid="regex-pattern"
          value={pattern}
          onChange={(event) => setPattern(event.target.value)}
          rows={3}
          spellCheck={false}
          style={{
            ...styles.input,
            resize: "vertical",
            fontFamily: "monospace",
          }}
        />

        <label htmlFor="regex-flags" style={{ ...styles.label, marginTop: 14 }}>
          Flags
        </label>
        <input
          id="regex-flags"
          data-testid="regex-flags"
          value={flags}
          onChange={(event) => setFlags(event.target.value)}
          placeholder="e.g. gi"
          style={styles.input}
        />

        <label
          htmlFor="adversarial-seed"
          style={{ ...styles.label, marginTop: 14 }}
        >
          Adversarial input seed
        </label>
        <input
          id="adversarial-seed"
          data-testid="adversarial-seed"
          value={seed}
          onChange={(event) => setSeed(event.target.value)}
          maxLength={8}
          style={styles.input}
        />

        <p style={{ color: "#64748b", fontSize: 12 }}>
          Generated inputs repeat the seed and append a failing character.
        </p>

        <button
          type="button"
          data-testid="analyze-regex"
          onClick={runAnalysis}
          disabled={isRunning}
          style={{
            padding: "11px 16px",
            border: 0,
            borderRadius: 8,
            background: isRunning ? "#94a3b8" : "#1d4ed8",
            color: "#fff",
            fontWeight: 600,
            cursor: isRunning ? "not-allowed" : "pointer",
          }}
        >
          {isRunning ? "Analyzing..." : "Analyze pattern"}
        </button>

        {patternError && (
          <p
            data-testid="pattern-error"
            role="alert"
            style={{ color: "#b91c1c", marginBottom: 0 }}
          >
            {patternError}
          </p>
        )}
      </section>

      {risk && (
        <section style={{ ...styles.card, marginBottom: 16 }}>
          <h2 style={{ marginTop: 0, fontSize: 18 }}>Static risk assessment</h2>
          <p
            data-testid="risk-level"
            style={{
              display: "inline-block",
              padding: "6px 10px",
              borderRadius: 20,
              background:
                risk.level === "High"
                  ? "#fee2e2"
                  : risk.level === "Medium"
                    ? "#fef3c7"
                    : "#dcfce7",
              color:
                risk.level === "High"
                  ? "#991b1b"
                  : risk.level === "Medium"
                    ? "#92400e"
                    : "#166534",
              fontWeight: 700,
            }}
          >
            {risk.level} risk
          </p>
          <p data-testid="risk-reason">{risk.reason}</p>
          <p
            data-testid="analysis-disclaimer"
            style={{ color: "#64748b", fontSize: 13, marginBottom: 0 }}
          >
            This is heuristic static analysis. It cannot prove that a pattern is
            safe or vulnerable.
          </p>
        </section>
      )}

      {analysisError && (
        <p
          data-testid="analysis-error"
          role="alert"
          style={{
            ...styles.card,
            color: "#b91c1c",
            marginBottom: 16,
          }}
        >
          {analysisError}
        </p>
      )}

      {(results.length > 0 || isRunning) && (
        <section style={styles.card}>
          <h2 style={{ marginTop: 0, fontSize: 18 }}>
            Adversarial test results
          </h2>

          {isRunning && (
            <p role="status">Testing patterns in an isolated worker...</p>
          )}

          <div
            data-testid="analysis-results"
            style={{ display: "grid", gap: 10 }}
          >
            {results.map((result, index) => (
              <div
                data-testid="test-result"
                key={`${result.length}-${index}`}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 12,
                  padding: 12,
                  border: "1px solid #e2e8f0",
                  borderRadius: 8,
                }}
              >
                {result.timedOut ? (
                  <strong
                    data-testid="test-timeout"
                    style={{ color: "#b91c1c" }}
                  >
                    Execution timed out
                  </strong>
                ) : (
                  <>
                    <span>
                      Input length:{" "}
                      <strong data-testid="tested-length">
                        {result.length}
                      </strong>
                    </span>
                    <span>
                      Duration:{" "}
                      <strong data-testid="execution-time">
                        {result.duration} ms
                      </strong>
                    </span>
                  </>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
