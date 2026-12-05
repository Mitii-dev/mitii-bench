import { useEffect, useRef, useState } from "react";
import { PDFDocument, rgb } from "pdf-lib";
import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import pdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";

GlobalWorkerOptions.workerSrc = pdfWorker;

const FIELD_SIZES = {
  text: { width: 0.3, height: 0.06 },
  checkbox: { width: 0.04, height: 0.04 },
  signature: { width: 0.28, height: 0.07 },
};

const FIELD_LABELS = {
  text: "Text",
  checkbox: "Checkbox",
  signature: "Signature",
};

let nextFieldId = 1;

function createField(type, pageIndex, x, y) {
  const size = FIELD_SIZES[type];

  return {
    id: `field-${nextFieldId++}`,
    type,
    pageIndex,
    x: Math.min(Math.max(x, 0), 1 - size.width),
    y: Math.min(Math.max(y, 0), 1 - size.height),
    width: size.width,
    height: size.height,
    name: `${type}-${nextFieldId}`,
  };
}

function PDFPage({ page, fields, selectedFieldId, onPlace, onSelect }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    let renderTask;

    async function renderPage() {
      try {
        const pdfPage = await page.document.getPage(page.pageNumber);
        if (cancelled) return;

        const viewport = pdfPage.getViewport({ scale: 1 });
        const canvas = canvasRef.current;

        if (!canvas) return;

        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);

        renderTask = pdfPage.render({
          canvasContext: canvas.getContext("2d"),
          viewport,
        });

        await renderTask.promise;
      } catch {}
    }

    renderPage();

    return () => {
      cancelled = true;
      renderTask?.cancel?.();
    };
  }, [page.document, page.pageNumber]);

  function handlePageClick(event) {
    const bounds = event.currentTarget.getBoundingClientRect();

    if (!bounds.width || !bounds.height) return;

    const x = (event.clientX - bounds.left) / bounds.width;
    const y = (event.clientY - bounds.top) / bounds.height;

    onPlace(page.index, x, y);
  }

  return (
    <section
      data-testid="pdf-page"
      aria-label={`PDF page ${page.index + 1}`}
      style={{
        width: "min(100%, 680px)",
        margin: "0 auto 28px",
      }}
    >
      <div
        onClick={handlePageClick}
        style={{
          position: "relative",
          width: "100%",
          aspectRatio: `${page.width} / ${page.height}`,
          background: "#fff",
          border: "1px solid #cbd5e1",
          boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
          cursor: "crosshair",
          overflow: "hidden",
        }}
      >
        <canvas
          ref={canvasRef}
          aria-label={`Rendered PDF page ${page.index + 1}`}
          style={{
            display: "block",
            width: "100%",
            height: "100%",
          }}
        />

        {fields.map((field) => (
          <button
            key={field.id}
            type="button"
            data-testid="pdf-field"
            aria-label={`${FIELD_LABELS[field.type]} field on page ${
              field.pageIndex + 1
            }`}
            aria-pressed={selectedFieldId === field.id}
            onClick={(event) => {
              event.stopPropagation();
              onSelect(field.id);
            }}
            style={{
              position: "absolute",
              left: `${field.x * 100}%`,
              top: `${field.y * 100}%`,
              width: `${field.width * 100}%`,
              height: `${field.height * 100}%`,
              minWidth: field.type === "checkbox" ? 18 : 0,
              minHeight: field.type === "checkbox" ? 18 : 0,
              boxSizing: "border-box",
              border:
                selectedFieldId === field.id
                  ? "2px solid #2563eb"
                  : "1px solid #475569",
              background:
                field.type === "signature"
                  ? "rgba(254, 243, 199, 0.9)"
                  : "rgba(219, 234, 254, 0.85)",
              color: "#1e293b",
              fontSize: "11px",
              textAlign: "left",
              padding: "2px 4px",
              overflow: "hidden",
              cursor: "pointer",
            }}
          >
            {FIELD_LABELS[field.type]}
          </button>
        ))}
      </div>

      <div
        style={{
          textAlign: "center",
          color: "#64748b",
          fontSize: "12px",
          marginTop: "6px",
        }}
      >
        Page {page.index + 1}
      </div>
    </section>
  );
}

export function App() {
  const [sourceBytes, setSourceBytes] = useState(null);
  const [pdfJsDocument, setPdfJsDocument] = useState(null);
  const [pages, setPages] = useState([]);
  const [fields, setFields] = useState([]);
  const [selectedTool, setSelectedTool] = useState("text");
  const [selectedFieldId, setSelectedFieldId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const [exportUrl, setExportUrl] = useState("");
  const [exportName, setExportName] = useState("");

  const pdfJsDocumentRef = useRef(null);
  const exportUrlRef = useRef("");

  function clearExport() {
    if (exportUrlRef.current) {
      URL.revokeObjectURL(exportUrlRef.current);
      exportUrlRef.current = "";
    }

    setExportUrl("");
  }

  function clearWorkspace() {
    pdfJsDocumentRef.current?.destroy?.();
    pdfJsDocumentRef.current = null;

    setPdfJsDocument(null);
    setSourceBytes(null);
    setPages([]);
    setFields([]);
    setSelectedFieldId(null);
    setExportName("");
    clearExport();
  }

  useEffect(() => {
    return () => {
      pdfJsDocumentRef.current?.destroy?.();

      if (exportUrlRef.current) {
        URL.revokeObjectURL(exportUrlRef.current);
      }
    };
  }, []);

  async function handleFileChange(event) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    clearWorkspace();
    setError("");

    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      setError("Please select a valid PDF file.");
      return;
    }

    setLoading(true);

    try {
      const bytes = new Uint8Array(await file.arrayBuffer());

      const [pdfDocument, loadingTask] = [
        await PDFDocument.load(bytes),
        getDocument({ data: bytes.slice() }),
      ];

      const renderedDocument = await loadingTask.promise;
      const sourcePages = pdfDocument.getPages();

      if (!sourcePages.length) {
        renderedDocument.destroy?.();
        throw new Error("The PDF does not contain any pages.");
      }

      const pageDetails = sourcePages.map((sourcePage, index) => {
        const size = sourcePage.getSize();

        return {
          index,
          pageNumber: index + 1,
          width: size.width,
          height: size.height,
          document: renderedDocument,
        };
      });

      pdfJsDocumentRef.current = renderedDocument;

      setSourceBytes(bytes);
      setPdfJsDocument(renderedDocument);
      setPages(pageDetails);
      setExportName(`${file.name.replace(/\.pdf$/i, "")}-filled.pdf`);
    } catch (err) {
      setError(err?.message || "Unable to load this PDF.");
    } finally {
      setLoading(false);
    }
  }

  function placeField(pageIndex, x, y) {
    if (!FIELD_SIZES[selectedTool]) return;

    const field = createField(selectedTool, pageIndex, x, y);

    setFields((current) => [...current, field]);
    setSelectedFieldId(field.id);
    clearExport();
  }

  function removeSelectedField() {
    if (!selectedFieldId) return;

    setFields((current) =>
      current.filter((field) => field.id !== selectedFieldId),
    );

    setSelectedFieldId(null);
    clearExport();
  }

  async function exportPDF() {
    if (!sourceBytes || !pages.length || exporting) return;

    setExporting(true);
    setError("");
    clearExport();

    try {
      // Reload the original bytes so the uploaded document is never mutated.
      const outputDocument = await PDFDocument.load(sourceBytes.slice());
      const outputPages = outputDocument.getPages();
      const form = outputDocument.getForm();

      for (const field of fields) {
        const page = outputPages[field.pageIndex];

        if (!page) continue;

        const pageWidth = pages[field.pageIndex].width;
        const pageHeight = pages[field.pageIndex].height;

        const x = field.x * pageWidth;
        const width = field.width * pageWidth;
        const height = field.height * pageHeight;
        const y = pageHeight - (field.y + field.height) * pageHeight;

        if (field.type === "text") {
          const textField = form.createTextField(field.name);

          textField.addToPage(page, {
            x,
            y,
            width,
            height,
            fontSize: 12,
            borderWidth: 1,
          });
        } else if (field.type === "checkbox") {
          const checkbox = form.createCheckBox(field.name);

          checkbox.addToPage(page, {
            x,
            y,
            width,
            height,
            borderWidth: 1,
          });
        } else if (field.type === "signature") {
          page.drawRectangle({
            x,
            y,
            width,
            height,
            borderColor: rgb(0.25, 0.3, 0.4),
            borderWidth: 1,
          });

          page.drawText("SIGNATURE", {
            x: x + 4,
            y: y + height / 2 - 4,
            size: 8,
            color: rgb(0.25, 0.3, 0.4),
          });
        }
      }

      const bytes = await outputDocument.save();
      const blob = new Blob([bytes], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);

      exportUrlRef.current = url;
      setExportUrl(url);
    } catch (err) {
      setError(err?.message || "Unable to export this PDF.");
    } finally {
      setExporting(false);
    }
  }

  return (
    <main
      data-testid="pdf-workspace"
      style={{
        maxWidth: "1000px",
        margin: "0 auto",
        padding: "24px",
        fontFamily: "Arial, sans-serif",
        color: "#0f172a",
      }}
    >
      <header style={{ marginBottom: "24px" }}>
        <h1 style={{ fontSize: "26px", margin: "0 0 8px" }}>
          PDF Form Field Designer
        </h1>
        <p style={{ color: "#64748b", margin: 0 }}>
          Place text, checkbox, and signature fields on your PDF pages.
        </p>
      </header>

      <section
        style={{
          display: "flex",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "20px",
        }}
      >
        <label
          htmlFor="pdf-file-input"
          style={{ fontWeight: 600, fontSize: "14px" }}
        >
          Upload PDF
        </label>

        <input
          id="pdf-file-input"
          data-testid="pdf-file-input"
          type="file"
          accept="application/pdf,.pdf"
          onChange={handleFileChange}
        />
      </section>

      {loading && (
        <p data-testid="pdf-loading" role="status">
          Loading PDF...
        </p>
      )}

      {error && (
        <p
          data-testid="pdf-error"
          role="alert"
          style={{
            color: "#b91c1c",
            background: "#fef2f2",
            padding: "10px 12px",
            borderRadius: "6px",
          }}
        >
          {error}
        </p>
      )}

      {pdfJsDocument && (
        <>
          <section
            aria-label="Field tools"
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "8px",
              alignItems: "center",
              padding: "12px",
              border: "1px solid #e2e8f0",
              borderRadius: "8px",
              marginBottom: "16px",
            }}
          >
            {Object.entries(FIELD_LABELS).map(([type, label]) => (
              <button
                key={type}
                type="button"
                data-testid={`field-tool-${type}`}
                aria-pressed={selectedTool === type}
                onClick={() => setSelectedTool(type)}
                style={{
                  padding: "8px 12px",
                  borderRadius: "6px",
                  border:
                    selectedTool === type
                      ? "2px solid #2563eb"
                      : "1px solid #cbd5e1",
                  background: selectedTool === type ? "#eff6ff" : "#fff",
                  cursor: "pointer",
                }}
              >
                {label}
              </button>
            ))}

            <button
              type="button"
              onClick={removeSelectedField}
              disabled={!selectedFieldId}
              style={{
                padding: "8px 12px",
                borderRadius: "6px",
                border: "1px solid #cbd5e1",
                background: "#fff",
                cursor: selectedFieldId ? "pointer" : "not-allowed",
              }}
            >
              Remove selected
            </button>

            <span
              data-testid="field-count"
              style={{ marginLeft: "auto", fontSize: "14px" }}
            >
              {fields.length} {fields.length === 1 ? "field" : "fields"}
            </span>
          </section>

          <p style={{ color: "#64748b", fontSize: "13px" }}>
            Select a field tool, then click a page to place it. Select a placed
            field and use Remove selected to delete it.
          </p>

          <div data-testid="pdf-page-list">
            {pages.map((page) => (
              <PDFPage
                key={page.index}
                page={page}
                fields={fields.filter(
                  (field) => field.pageIndex === page.index,
                )}
                selectedFieldId={selectedFieldId}
                onPlace={placeField}
                onSelect={setSelectedFieldId}
              />
            ))}
          </div>

          <section
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "12px",
              alignItems: "center",
              marginTop: "20px",
            }}
          >
            <button
              type="button"
              data-testid="export-pdf"
              onClick={exportPDF}
              disabled={!sourceBytes || exporting}
              style={{
                padding: "10px 16px",
                border: 0,
                borderRadius: "6px",
                background: "#1d4ed8",
                color: "#fff",
                cursor: exporting ? "wait" : "pointer",
                opacity: exporting ? 0.65 : 1,
              }}
            >
              {exporting ? "Exporting..." : "Export PDF"}
            </button>

            {exportUrl && (
              <a
                data-testid="export-download"
                href={exportUrl}
                download={exportName}
              >
                Download {exportName}
              </a>
            )}
          </section>
        </>
      )}
    </main>
  );
}
