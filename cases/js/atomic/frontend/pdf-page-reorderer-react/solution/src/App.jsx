import { useEffect, useRef, useState } from "react";
import { degrees, PDFDocument } from "pdf-lib";

let nextPageId = 1;

function createPageEntry(page, sourceIndex) {
  const size = page.getSize();

  return {
    id: nextPageId++,
    sourceIndex,
    width: size.width,
    height: size.height,
    rotation: ((page.getRotation().angle % 360) + 360) % 360,
  };
}

function rotateValue(value, amount) {
  return (((value + amount) % 360) + 360) % 360;
}

function moveItem(items, index, direction) {
  const destination = index + direction;

  if (destination < 0 || destination >= items.length) {
    return items;
  }

  const next = [...items];
  [next[index], next[destination]] = [next[destination], next[index]];
  return next;
}

export function App() {
  const [sourceDocument, setSourceDocument] = useState(null);
  const [pages, setPages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const [exportUrl, setExportUrl] = useState("");
  const [exportName, setExportName] = useState("");

  const exportUrlRef = useRef("");

  function clearExport() {
    if (exportUrlRef.current) {
      URL.revokeObjectURL(exportUrlRef.current);
      exportUrlRef.current = "";
    }

    setExportUrl("");
  }

  useEffect(() => {
    return () => {
      if (exportUrlRef.current) {
        URL.revokeObjectURL(exportUrlRef.current);
      }
    };
  }, []);

  async function handleFileChange(event) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    clearExport();
    setError("");
    setExportName("");
    setPages([]);
    setSourceDocument(null);

    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      setError("Please select a valid PDF file.");
      return;
    }

    setLoading(true);

    try {
      const document = await PDFDocument.load(await file.arrayBuffer());
      const documentPages = document.getPages();

      if (documentPages.length === 0) {
        throw new Error("The PDF does not contain any pages.");
      }

      setSourceDocument(document);
      setPages(
        documentPages.map((page, index) => createPageEntry(page, index)),
      );
      setExportName(`${file.name.replace(/\.pdf$/i, "")}-reordered.pdf`);
    } catch (err) {
      setError(err.message || "Unable to load this PDF.");
    } finally {
      setLoading(false);
    }
  }

  function updatePage(pageId, updater) {
    setPages((current) =>
      current.map((page) => (page.id === pageId ? updater(page) : page)),
    );
    clearExport();
  }

  function movePage(index, direction) {
    setPages((current) => moveItem(current, index, direction));
    clearExport();
  }

  function rotatePage(pageId, amount) {
    updatePage(pageId, (page) => ({
      ...page,
      rotation: rotateValue(page.rotation, amount),
    }));
  }

  function duplicatePage(index) {
    const original = pages[index];

    const duplicate = {
      ...original,
      id: nextPageId++,
    };

    setPages((current) => [
      ...current.slice(0, index + 1),
      duplicate,
      ...current.slice(index + 1),
    ]);

    clearExport();
  }

  function removePage(pageId) {
    if (pages.length <= 1) return;

    setPages((current) => current.filter((page) => page.id !== pageId));

    clearExport();
  }

  async function exportPDF() {
    if (!sourceDocument || pages.length === 0 || exporting) return;

    setExporting(true);
    setError("");
    clearExport();

    try {
      const outputDocument = await PDFDocument.create();

      const copiedPages = await outputDocument.copyPages(
        sourceDocument,
        pages.map((page) => page.sourceIndex),
      );

      copiedPages.forEach((page, index) => {
        page.setRotation(degrees(pages[index].rotation));
        outputDocument.addPage(page);
      });

      const bytes = await outputDocument.save();
      const blob = new Blob([bytes], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);

      exportUrlRef.current = url;
      setExportUrl(url);
    } catch (err) {
      setError(err.message || "Unable to export the PDF.");
    } finally {
      setExporting(false);
    }
  }

  return (
    <main
      data-testid="pdf-workspace"
      style={{
        maxWidth: 1000,
        margin: "32px auto",
        padding: 24,
        fontFamily: "Arial, sans-serif",
        color: "#1f2937",
      }}
    >
      <header style={{ marginBottom: 24 }}>
        <h1>PDF Page Reordering Workspace</h1>
        <p>Arrange, rotate, duplicate, and remove PDF pages.</p>
      </header>

      <section style={sectionStyle}>
        <label style={{ display: "block", fontWeight: 600 }}>
          Select PDF document
        </label>

        <input
          data-testid="pdf-file-input"
          aria-label="Select PDF document"
          type="file"
          accept=".pdf,application/pdf"
          disabled={loading || exporting}
          onChange={handleFileChange}
          style={{ marginTop: 10 }}
        />

        {loading && (
          <p data-testid="pdf-loading" role="status">
            Loading PDF...
          </p>
        )}

        {error && (
          <p data-testid="pdf-error" role="alert" style={{ color: "#b91c1c" }}>
            {error}
          </p>
        )}
      </section>

      {sourceDocument && (
        <>
          <section style={sectionStyle}>
            <div style={summaryStyle}>
              <h2>Document pages</h2>
              <span data-testid="page-count">
                {pages.length} {pages.length === 1 ? "page" : "pages"}
              </span>
            </div>

            <div data-testid="pdf-page-list" style={pageGridStyle}>
              {pages.map((page, index) => (
                <article
                  key={page.id}
                  data-testid="pdf-page"
                  style={pageCardStyle}
                >
                  <div
                    style={{
                      ...paperStyle,
                      aspectRatio:
                        page.rotation === 90 || page.rotation === 270
                          ? `${page.height} / ${page.width}`
                          : `${page.width} / ${page.height}`,
                    }}
                  >
                    <span style={{ fontSize: 13, color: "#64748b" }}>
                      PDF PAGE
                    </span>
                    <strong style={{ fontSize: 24 }}>{index + 1}</strong>
                    <span style={{ fontSize: 11, color: "#64748b" }}>
                      {Math.round(page.width)} × {Math.round(page.height)}
                    </span>
                  </div>

                  <div style={{ marginTop: 12 }}>
                    <strong data-testid="page-position">
                      Page {index + 1}
                    </strong>
                    <p style={{ fontSize: 13, color: "#64748b" }}>
                      Rotation: {page.rotation}°
                    </p>
                  </div>

                  <div style={buttonGridStyle}>
                    <button
                      data-testid="page-move-up"
                      aria-label={`Move page ${index + 1} up`}
                      disabled={loading || exporting || index === 0}
                      onClick={() => movePage(index, -1)}
                    >
                      Move up
                    </button>

                    <button
                      data-testid="page-move-down"
                      aria-label={`Move page ${index + 1} down`}
                      disabled={
                        loading || exporting || index === pages.length - 1
                      }
                      onClick={() => movePage(index, 1)}
                    >
                      Move down
                    </button>

                    <button
                      data-testid="page-rotate-left"
                      aria-label={`Rotate page ${index + 1} left`}
                      disabled={loading || exporting}
                      onClick={() => rotatePage(page.id, -90)}
                    >
                      Rotate left
                    </button>

                    <button
                      data-testid="page-rotate-right"
                      aria-label={`Rotate page ${index + 1} right`}
                      disabled={loading || exporting}
                      onClick={() => rotatePage(page.id, 90)}
                    >
                      Rotate right
                    </button>

                    <button
                      data-testid="page-duplicate"
                      aria-label={`Duplicate page ${index + 1}`}
                      disabled={loading || exporting}
                      onClick={() => duplicatePage(index)}
                    >
                      Duplicate
                    </button>

                    <button
                      data-testid="page-remove"
                      aria-label={`Remove page ${index + 1}`}
                      disabled={loading || exporting || pages.length === 1}
                      onClick={() => removePage(page.id)}
                    >
                      Remove
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section style={sectionStyle}>
            <h2>Export document</h2>

            <button
              data-testid="export-pdf"
              disabled={loading || exporting || pages.length === 0}
              onClick={exportPDF}
              style={primaryButtonStyle}
            >
              {exporting ? "Exporting..." : "Export PDF"}
            </button>

            {exportUrl && (
              <p>
                <a
                  data-testid="export-download"
                  href={exportUrl}
                  download={exportName}
                >
                  Download {exportName}
                </a>
              </p>
            )}
          </section>
        </>
      )}
    </main>
  );
}

const sectionStyle = {
  border: "1px solid #d1d5db",
  borderRadius: 10,
  padding: 20,
  marginBottom: 20,
};

const summaryStyle = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 12,
  marginBottom: 18,
};

const pageGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))",
  gap: 16,
};

const pageCardStyle = {
  border: "1px solid #d1d5db",
  borderRadius: 8,
  padding: 14,
  minWidth: 0,
};

const paperStyle = {
  width: "100%",
  maxWidth: 190,
  margin: "0 auto",
  background: "#f8fafc",
  border: "1px solid #cbd5e1",
  boxShadow: "0 2px 5px rgba(0,0,0,0.08)",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "space-around",
  padding: 12,
  boxSizing: "border-box",
};

const buttonGridStyle = {
  display: "grid",
  gridTemplateColumns: "1fr 1fr",
  gap: 6,
  marginTop: 12,
};

const primaryButtonStyle = {
  padding: "10px 18px",
  background: "#1d4ed8",
  color: "#fff",
  border: 0,
  borderRadius: 6,
  cursor: "pointer",
};
