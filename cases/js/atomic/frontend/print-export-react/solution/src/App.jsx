import React, { useEffect, useRef, useState } from "react";

const REPORT_SECTIONS = [
  {
    id: "operations",
    title: "Operations",
    records: [
      { metric: "Completed orders", value: 1240, change: "+8.4%" },
      { metric: "Pending orders", value: 86, change: "-3.2%" },
      {
        metric: "Average processing time",
        value: "2.4 hours",
        change: "-5.1%",
      },
      { metric: "Fulfillment rate", value: "96.8%", change: "+1.7%" },
    ],
  },
  {
    id: "engineering",
    title: "Engineering",
    records: [
      { metric: "Deployments", value: 42, change: "+12.0%" },
      { metric: "Open incidents", value: 7, change: "-2.0%" },
      { metric: "Resolved issues", value: 318, change: "+6.5%" },
      { metric: "Service availability", value: "99.95%", change: "+0.1%" },
    ],
  },
  {
    id: "support",
    title: "Customer Support",
    records: [
      { metric: "Tickets received", value: 562, change: "+4.2%" },
      { metric: "Tickets resolved", value: 548, change: "+5.8%" },
      { metric: "Average response time", value: "18 minutes", change: "-7.3%" },
      { metric: "Customer satisfaction", value: "94.2%", change: "+2.1%" },
    ],
  },
];

const styles = {
  page: {
    minHeight: "100vh",
    padding: "32px 20px",
    background: "#f3f5f9",
    color: "#182230",
    fontFamily: "Arial, sans-serif",
  },
  container: {
    maxWidth: 1050,
    margin: "0 auto",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 16,
    flexWrap: "wrap",
    marginBottom: 24,
  },
  eyebrow: {
    color: "#64748b",
    fontSize: 12,
    fontWeight: 700,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    margin: "0 0 8px",
  },
  heading: {
    fontSize: 30,
    margin: 0,
  },
  subtitle: {
    color: "#64748b",
    margin: "8px 0 0",
    fontSize: 14,
  },
  panel: {
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
  },
  toolbar: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 12,
  },
  button: {
    border: 0,
    borderRadius: 8,
    padding: "10px 16px",
    background: "#2457c5",
    color: "#ffffff",
    fontWeight: 600,
    cursor: "pointer",
  },
  secondaryButton: {
    border: "1px solid #cbd5e1",
    borderRadius: 8,
    padding: "9px 15px",
    background: "#ffffff",
    color: "#243247",
    fontWeight: 600,
    cursor: "pointer",
  },
  dangerButton: {
    border: 0,
    borderRadius: 8,
    padding: "9px 15px",
    background: "#b42318",
    color: "#ffffff",
    fontWeight: 600,
    cursor: "pointer",
  },
  select: {
    padding: "10px 12px",
    border: "1px solid #cbd5e1",
    borderRadius: 8,
    background: "#ffffff",
    color: "#182230",
  },
  sectionHeading: {
    fontSize: 18,
    margin: "0 0 14px",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    textAlign: "left",
  },
  cell: {
    padding: "12px 10px",
    borderBottom: "1px solid #e8edf3",
    fontSize: 14,
  },
  muted: {
    color: "#64748b",
    fontSize: 13,
  },
  progressTrack: {
    height: 9,
    background: "#e2e8f0",
    borderRadius: 10,
    overflow: "hidden",
    marginTop: 10,
  },
  progressFill: {
    height: "100%",
    background: "#2457c5",
    transition: "width 120ms linear",
  },
};

function createCsv(sections) {
  const rows = [["Section", "Metric", "Value", "Change"]];

  sections.forEach((section) => {
    section.records.forEach((record) => {
      rows.push([section.title, record.metric, record.value, record.change]);
    });
  });

  const escapeCell = (value) => {
    const text = String(value ?? "");
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };

  return rows.map((row) => row.map(escapeCell).join(",")).join("\r\n");
}

function createJson(sections) {
  return JSON.stringify(
    {
      title: "Business Performance Report",
      exportedAt: new Date().toISOString(),
      sections,
    },
    null,
    2,
  );
}

function downloadFile(content, mimeType, filename) {
  const blob = new Blob([content], { type: mimeType });
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  URL.revokeObjectURL(objectUrl);
}

function waitForNextChunk() {
  return new Promise((resolve) => {
    setTimeout(resolve, 25);
  });
}

export function App() {
  const [pageBreaks, setPageBreaks] = useState(true);
  const [format, setFormat] = useState("csv");
  const [progress, setProgress] = useState(0);
  const [isExporting, setIsExporting] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  const exportControllerRef = useRef(null);

  useEffect(() => {
    return () => {
      exportControllerRef.current?.abort();
    };
  }, []);

  const handlePrint = () => {
    setError("");
    window.print();
  };

  const handleExport = async () => {
    if (isExporting) return;

    setError("");
    setStatus("");
    setProgress(0);

    if (format !== "csv" && format !== "json") {
      setError(
        `${format.toUpperCase()} export is not supported. Choose CSV or JSON.`,
      );
      return;
    }

    const controller = new AbortController();
    exportControllerRef.current = controller;

    setIsExporting(true);

    try {
      const records = REPORT_SECTIONS.flatMap((section) => section.records);
      const totalChunks = 6;
      const chunkSize = Math.ceil(records.length / totalChunks);

      for (let chunk = 0; chunk < totalChunks; chunk += 1) {
        if (controller.signal.aborted) {
          throw new DOMException("Export cancelled", "AbortError");
        }

        await waitForNextChunk();

        if (controller.signal.aborted) {
          throw new DOMException("Export cancelled", "AbortError");
        }

        const completed = Math.min((chunk + 1) * chunkSize, records.length);

        setProgress(
          Math.min(100, Math.round((completed / records.length) * 100)),
        );
      }

      if (controller.signal.aborted) {
        throw new DOMException("Export cancelled", "AbortError");
      }

      const timestamp = new Date().toISOString().slice(0, 10);
      const content =
        format === "csv"
          ? createCsv(REPORT_SECTIONS)
          : createJson(REPORT_SECTIONS);

      const mimeType =
        format === "csv"
          ? "text/csv;charset=utf-8"
          : "application/json;charset=utf-8";

      const filename = `business-report-${timestamp}.${format}`;

      downloadFile(content, mimeType, filename);
      setProgress(100);
      setStatus(`${format.toUpperCase()} export completed successfully.`);
    } catch (exportError) {
      if (exportError?.name === "AbortError") {
        setStatus("Export cancelled.");
      } else {
        setError("The export could not be completed. Please try again.");
      }
    } finally {
      setIsExporting(false);
      exportControllerRef.current = null;
    }
  };

  const handleCancel = () => {
    exportControllerRef.current?.abort();
  };

  return (
    <main style={styles.page} data-testid="print-export-manager">
      <style>
        {`
          @media print {
            body {
              background: #ffffff !important;
              color: #111827 !important;
            }

            .print-export-controls {
              display: none !important;
            }

            .print-export-page {
              padding: 0 !important;
              background: #ffffff !important;
            }

            .print-export-panel {
              border: 0 !important;
              box-shadow: none !important;
              padding: 0 !important;
              margin-bottom: 24px !important;
            }

            .print-export-section {
              break-inside: avoid;
              page-break-inside: avoid;
            }

            .print-export-section.force-page-break {
              break-before: page;
              page-break-before: always;
            }

            .print-export-section table {
              width: 100%;
              border-collapse: collapse;
            }

            .print-export-section th,
            .print-export-section td {
              border-bottom: 1px solid #d1d5db !important;
              color: #111827 !important;
            }
          }
        `}
      </style>

      <div style={styles.container} className="print-export-page">
        <header style={styles.header}>
          <div>
            <p style={styles.eyebrow}>Reporting workspace</p>
            <h1 style={styles.heading}>Business Performance</h1>
            <p style={styles.subtitle}>
              Review, print, and export your reporting data.
            </p>
          </div>
        </header>

        <section
          className="print-export-controls print-export-panel"
          style={styles.panel}
          aria-label="Print controls"
        >
          <h2 style={styles.sectionHeading}>Print settings</h2>

          <div style={styles.toolbar}>
            <button
              type="button"
              style={styles.button}
              data-testid="print-button"
              onClick={handlePrint}
            >
              Print report
            </button>

            <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <input
                type="checkbox"
                data-testid="page-break-toggle"
                checked={pageBreaks}
                onChange={(event) => setPageBreaks(event.target.checked)}
              />
              Start each section on a new page
            </label>
          </div>
        </section>

        <section
          className="print-export-controls print-export-panel"
          style={styles.panel}
          aria-label="Export controls"
        >
          <h2 style={styles.sectionHeading}>Export report</h2>

          <div style={styles.toolbar}>
            <label htmlFor="export-format">File format</label>

            <select
              id="export-format"
              data-testid="export-format"
              style={styles.select}
              value={format}
              onChange={(event) => {
                setFormat(event.target.value);
                setError("");
                setStatus("");
              }}
              disabled={isExporting}
            >
              <option value="csv">CSV (.csv)</option>
              <option value="json">JSON (.json)</option>
              <option value="xlsx">Excel (.xlsx) — unsupported</option>
            </select>

            <button
              type="button"
              data-testid="export-button"
              style={{
                ...styles.button,
                opacity: isExporting ? 0.6 : 1,
                cursor: isExporting ? "not-allowed" : "pointer",
              }}
              onClick={handleExport}
              disabled={isExporting}
            >
              {isExporting ? "Exporting..." : "Export file"}
            </button>

            {isExporting && (
              <button
                type="button"
                data-testid="cancel-export"
                style={styles.dangerButton}
                onClick={handleCancel}
              >
                Cancel export
              </button>
            )}
          </div>

          {isExporting && (
            <div
              style={{ marginTop: 18 }}
              data-testid="export-progress"
              role="progressbar"
              aria-label="Export progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
            >
              <div style={styles.toolbar}>
                <strong>Preparing file</strong>
                <span style={styles.muted}>{progress}%</span>
              </div>
              <div style={styles.progressTrack}>
                <div
                  style={{
                    ...styles.progressFill,
                    width: `${progress}%`,
                  }}
                />
              </div>
            </div>
          )}

          <p
            data-testid="export-status"
            role="status"
            style={{ ...styles.muted, marginBottom: 0 }}
          >
            {status}
          </p>

          {error && (
            <p
              data-testid="export-error"
              role="alert"
              style={{ color: "#b42318", marginBottom: 0 }}
            >
              {error}
            </p>
          )}
        </section>

        <section
          data-testid="report-content"
          className="print-export-panel"
          style={styles.panel}
        >
          <div style={{ marginBottom: 22 }}>
            <p style={styles.eyebrow}>Monthly summary</p>
            <h2 style={{ margin: "0 0 6px", fontSize: 24 }}>
              Business Performance Report
            </h2>
            <p style={styles.muted}>Reporting period: December 2026</p>
          </div>

          {REPORT_SECTIONS.map((section, index) => (
            <section
              key={section.id}
              data-testid="report-section"
              className={`print-export-section ${
                pageBreaks && index > 0 ? "force-page-break" : ""
              }`}
              style={{ marginBottom: 30 }}
            >
              <h3 style={styles.sectionHeading}>{section.title}</h3>

              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.cell}>Metric</th>
                    <th style={styles.cell}>Value</th>
                    <th style={styles.cell}>Change</th>
                  </tr>
                </thead>
                <tbody>
                  {section.records.map((record) => (
                    <tr key={record.metric}>
                      <td style={styles.cell}>{record.metric}</td>
                      <td style={styles.cell}>{record.value}</td>
                      <td style={styles.cell}>{record.change}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ))}
        </section>
      </div>
    </main>
  );
}

