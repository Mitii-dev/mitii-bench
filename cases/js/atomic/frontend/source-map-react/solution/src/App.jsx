import { useMemo, useState } from "react";

const SAMPLE_INPUT = {
  generatedCode: "function add(a,b){return a+b;}\nconsole.log(add(1,2));",
  sourceMap: {
    version: 3,
    file: "bundle.js",
    sourceRoot: "",
    sources: ["src/math.js", "src/index.js"],
    names: [],
    mappings: "AAAA,MAAM,CAAC;ACAA",
  },
};

const BASE64_VALUES = (() => {
  const alphabet =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  return new Map([...alphabet].map((character, index) => [character, index]));
})();

const styles = {
  page: {
    maxWidth: 1080,
    margin: "32px auto",
    padding: "0 20px",
    fontFamily: "Arial, sans-serif",
    color: "#202938",
  },
  panel: {
    border: "1px solid #dce2ea",
    borderRadius: 10,
    padding: 18,
    marginBottom: 18,
    background: "#fff",
  },
  textarea: {
    width: "100%",
    minHeight: 260,
    boxSizing: "border-box",
    padding: 12,
    border: "1px solid #cbd5e1",
    borderRadius: 7,
    fontFamily: "monospace",
    fontSize: 13,
    lineHeight: 1.5,
  },
  button: {
    marginTop: 12,
    padding: "10px 16px",
    border: 0,
    borderRadius: 7,
    background: "#243b63",
    color: "#fff",
    fontWeight: 600,
    cursor: "pointer",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
    gap: 12,
  },
  metric: {
    padding: 15,
    border: "1px solid #dce2ea",
    borderRadius: 8,
    background: "#f8fafc",
  },
  metricValue: {
    display: "block",
    fontSize: 24,
    marginTop: 7,
  },
  tableWrap: {
    overflowX: "auto",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    textAlign: "left",
    fontSize: 14,
  },
  cell: {
    padding: "12px 10px",
    borderBottom: "1px solid #e5eaf0",
    verticalAlign: "top",
  },
  error: {
    marginTop: 12,
    padding: 12,
    borderRadius: 7,
    color: "#a61b1b",
    background: "#fff1f1",
  },
  muted: {
    color: "#64748b",
    lineHeight: 1.5,
  },
};

function utf8ByteLength(value) {
  return new TextEncoder().encode(value).length;
}

function formatBytes(bytes) {
  if (bytes < 1000) return `${bytes} B`;

  const units = ["KB", "MB", "GB"];
  let value = bytes;
  let index = -1;

  while (value >= 1000 && index < units.length - 1) {
    value /= 1000;
    index += 1;
  }

  return `${value.toFixed(2)} ${units[index]}`;
}

function decodeVlq(segment) {
  const values = [];
  let value = 0;
  let shift = 0;

  for (const character of segment) {
    const digit = BASE64_VALUES.get(character);

    if (digit === undefined) {
      throw new Error(`Invalid Base64 VLQ character: "${character}".`);
    }

    const continuation = digit & 32;
    value += (digit & 31) * 2 ** shift;

    if (!Number.isSafeInteger(value)) {
      throw new Error("VLQ value exceeds the safe integer range.");
    }

    if (continuation) {
      shift += 5;

      if (shift > 50) {
        throw new Error("VLQ value is too large.");
      }

      continue;
    }

    const negative = value & 1;
    const magnitude = Math.floor(value / 2);

    values.push(negative ? -magnitude : magnitude);
    value = 0;
    shift = 0;
  }

  if (shift !== 0) {
    throw new Error("Incomplete Base64 VLQ value.");
  }

  return values;
}

function decodeMappings(mappings, sources, names) {
  if (typeof mappings !== "string") {
    throw new Error("Source map mappings must be a string.");
  }

  const lines = mappings.split(";");
  let previousSource = 0;
  let previousOriginalLine = 0;
  let previousOriginalColumn = 0;
  let previousName = 0;

  return lines.map((line, lineIndex) => {
    if (!line) return [];

    let previousGeneratedColumn = 0;

    return line.split(",").map((segmentText) => {
      if (!segmentText) {
        throw new Error(
          `Empty mapping segment on generated line ${lineIndex + 1}.`,
        );
      }

      const fields = decodeVlq(segmentText);

      if (![1, 4, 5].includes(fields.length)) {
        throw new Error(
          `Invalid mapping segment length on generated line ${lineIndex + 1}.`,
        );
      }

      previousGeneratedColumn += fields[0];

      if (
        !Number.isSafeInteger(previousGeneratedColumn) ||
        previousGeneratedColumn < 0
      ) {
        throw new Error("Generated columns must be non-negative integers.");
      }

      if (fields.length === 1) {
        return {
          generatedColumn: previousGeneratedColumn,
          sourceIndex: null,
        };
      }

      previousSource += fields[1];
      previousOriginalLine += fields[2];
      previousOriginalColumn += fields[3];

      if (
        !Number.isSafeInteger(previousSource) ||
        previousSource < 0 ||
        previousSource >= sources.length
      ) {
        throw new Error("Mapping references an invalid source index.");
      }

      if (
        !Number.isSafeInteger(previousOriginalLine) ||
        previousOriginalLine < 0 ||
        !Number.isSafeInteger(previousOriginalColumn) ||
        previousOriginalColumn < 0
      ) {
        throw new Error("Mapping contains an invalid original position.");
      }

      let nameIndex = null;

      if (fields.length === 5) {
        previousName += fields[4];

        if (
          !Number.isSafeInteger(previousName) ||
          previousName < 0 ||
          previousName >= names.length
        ) {
          throw new Error("Mapping references an invalid name index.");
        }

        nameIndex = previousName;
      }

      return {
        generatedColumn: previousGeneratedColumn,
        sourceIndex: previousSource,
        originalLine: previousOriginalLine,
        originalColumn: previousOriginalColumn,
        nameIndex,
      };
    });
  });
}

function resolveSourcePath(sourceRoot, source) {
  if (
    !sourceRoot ||
    /^[a-z][a-z\d+.-]*:/i.test(source) ||
    source.startsWith("/")
  ) {
    return source;
  }

  return `${sourceRoot.replace(/\/+$/, "")}/${source.replace(/^\/+/, "")}`;
}

function validateInput(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("Input must be a JSON object.");
  }

  if (typeof input.generatedCode !== "string") {
    throw new Error("generatedCode must be a string.");
  }

  const map = input.sourceMap;

  if (!map || typeof map !== "object" || Array.isArray(map)) {
    throw new Error("sourceMap must be an object.");
  }

  if (map.version !== 3) {
    throw new Error("Only source map version 3 is supported.");
  }

  if (
    !Array.isArray(map.sources) ||
    !map.sources.every((source) => typeof source === "string" && source.trim())
  ) {
    throw new Error("sourceMap.sources must be an array of non-empty strings.");
  }

  if (map.sourceRoot !== undefined && typeof map.sourceRoot !== "string") {
    throw new Error("sourceRoot must be a string when provided.");
  }

  const names = map.names ?? [];

  if (
    !Array.isArray(names) ||
    !names.every((name) => typeof name === "string")
  ) {
    throw new Error("sourceMap.names must be an array of strings.");
  }

  if (typeof map.mappings !== "string") {
    throw new Error("sourceMap.mappings must be a string.");
  }

  if (map.sections !== undefined) {
    throw new Error("Indexed source maps are not supported.");
  }

  return {
    generatedCode: input.generatedCode,
    sources: map.sources,
    sourceRoot: map.sourceRoot || "",
    names,
    mappings: map.mappings,
  };
}

function analyzeSourceMap(input) {
  const validated = validateInput(input);
  const { generatedCode, sources, sourceRoot, names, mappings } = validated;

  const generatedLines = generatedCode.split(/\r?\n/);
  const decodedLines = decodeMappings(mappings, sources, names);

  if (decodedLines.length > generatedLines.length) {
    throw new Error(
      "Source map contains more generated lines than the bundle.",
    );
  }

  const sourceTotals = new Map();

  sources.forEach((source) => {
    const resolved = resolveSourcePath(sourceRoot, source);

    if (!sourceTotals.has(resolved)) {
      sourceTotals.set(resolved, 0);
    }
  });

  let mappedBytes = 0;

  decodedLines.forEach((segments, lineIndex) => {
    const generatedLine = generatedLines[lineIndex];

    for (let index = 0; index < segments.length; index += 1) {
      const segment = segments[index];
      const nextSegment = segments[index + 1];

      const start = segment.generatedColumn;
      const end = nextSegment
        ? nextSegment.generatedColumn
        : generatedLine.length;

      if (start > generatedLine.length || end > generatedLine.length) {
        throw new Error(
          `Mapping column exceeds generated line ${lineIndex + 1}.`,
        );
      }

      if (end < start) {
        throw new Error(
          `Mapping columns are out of order on generated line ${lineIndex + 1}.`,
        );
      }

      if (segment.sourceIndex === null || end === start) {
        continue;
      }

      const source = resolveSourcePath(
        sourceRoot,
        sources[segment.sourceIndex],
      );
      const contribution = utf8ByteLength(generatedLine.slice(start, end));

      sourceTotals.set(source, (sourceTotals.get(source) || 0) + contribution);

      mappedBytes += contribution;
    }
  });

  const totalBytes = utf8ByteLength(generatedCode);

  if (mappedBytes > totalBytes) {
    throw new Error("Mapped byte count exceeds generated bundle size.");
  }

  const contributions = [...sourceTotals.entries()]
    .filter(([, bytes]) => bytes > 0)
    .map(([source, bytes]) => ({
      source,
      bytes,
      share: mappedBytes === 0 ? 0 : (bytes / mappedBytes) * 100,
    }))
    .sort((a, b) => b.bytes - a.bytes || a.source.localeCompare(b.source))
    .slice(0, 10);

  return {
    totalBytes,
    mappedBytes,
    unmappedBytes: totalBytes - mappedBytes,
    sourceCount: contributions.length,
    contributions,
  };
}

function Metric({ label, value, testId }) {
  return (
    <div style={styles.metric}>
      <span>{label}</span>
      <strong style={styles.metricValue} data-testid={testId}>
        {value}
      </strong>
    </div>
  );
}

export function App() {
  const [inputText, setInputText] = useState(
    JSON.stringify(SAMPLE_INPUT, null, 2),
  );
  const [error, setError] = useState("");

  const [analysis, setAnalysis] = useState(() =>
    analyzeSourceMap(SAMPLE_INPUT),
  );

  const summary = useMemo(
    () => [
      {
        label: "Generated bytes",
        value: formatBytes(analysis.totalBytes),
        testId: "generated-bytes",
      },
      {
        label: "Mapped bytes",
        value: formatBytes(analysis.mappedBytes),
        testId: "mapped-bytes",
      },
      {
        label: "Unmapped bytes",
        value: formatBytes(analysis.unmappedBytes),
        testId: "unmapped-bytes",
      },
      {
        label: "Mapped sources",
        value: analysis.sourceCount,
        testId: "source-count",
      },
    ],
    [analysis],
  );

  function runAnalysis() {
    try {
      const parsed = JSON.parse(inputText);
      const result = analyzeSourceMap(parsed);

      setAnalysis(result);
      setError("");
    } catch (analysisError) {
      setError(
        analysisError instanceof Error
          ? analysisError.message
          : "Unable to analyze source map.",
      );
    }
  }

  return (
    <main style={styles.page} data-testid="source-map-explorer">
      <header style={{ marginBottom: 22 }}>
        <p style={{ color: "#64748b", marginBottom: 6 }}>BUILD ANALYSIS</p>
        <h1 style={{ margin: "0 0 8px" }}>Source Map Bundle Explorer</h1>
        <p style={styles.muted}>
          Explore how generated bundle bytes are attributed to original source
          files.
        </p>
      </header>

      <section style={styles.panel}>
        <h2 style={{ marginTop: 0 }}>Bundle and source map</h2>
        <label htmlFor="source-map-input">Analysis input JSON</label>
        <textarea
          id="source-map-input"
          data-testid="source-map-input"
          aria-label="Bundle and source map JSON"
          style={styles.textarea}
          value={inputText}
          onChange={(event) => setInputText(event.target.value)}
          spellCheck="false"
        />

        <button
          type="button"
          data-testid="analyze-bundle"
          style={styles.button}
          onClick={runAnalysis}
        >
          Analyze Bundle
        </button>

        {error && (
          <div role="alert" data-testid="analysis-error" style={styles.error}>
            {error}
          </div>
        )}
      </section>

      <section
        style={styles.panel}
        data-testid="bundle-summary"
        aria-label="Bundle summary"
      >
        <h2 style={{ marginTop: 0 }}>Bundle summary</h2>
        <div style={styles.grid}>
          {summary.map((item) => (
            <Metric
              key={item.testId}
              label={item.label}
              value={item.value}
              testId={item.testId}
            />
          ))}
        </div>
      </section>

      <section style={styles.panel} data-testid="source-contributions">
        <h2 style={{ marginTop: 0 }}>Source contributions</h2>
        <p style={styles.muted}>
          Top ten source files ranked by attributed generated bytes.
        </p>

        {analysis.contributions.length === 0 ? (
          <p data-testid="no-source-contributions">
            No generated bytes are attributed to a source file.
          </p>
        ) : (
          <div style={styles.tableWrap}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.cell}>Source file</th>
                  <th style={styles.cell}>Generated bytes</th>
                  <th style={styles.cell}>Mapped share</th>
                </tr>
              </thead>
              <tbody>
                {analysis.contributions.map((item) => (
                  <tr key={item.source} data-testid="source-row">
                    <td style={styles.cell}>
                      <strong data-testid="source-name">{item.source}</strong>
                    </td>
                    <td style={styles.cell} data-testid="source-size">
                      {formatBytes(item.bytes)}
                    </td>
                    <td style={styles.cell} data-testid="source-share">
                      {item.share.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p
        style={{ ...styles.muted, fontSize: 13 }}
        data-testid="analysis-disclaimer"
      >
        Contribution sizes are estimates based on generated-column mapping
        ranges. They are not exact original module sizes or compressed transfer
        sizes.
      </p>
    </main>
  );
}

