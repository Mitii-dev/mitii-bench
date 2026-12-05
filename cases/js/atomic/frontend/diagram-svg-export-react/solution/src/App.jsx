import { useMemo, useRef, useState } from "react";

const DIAGRAM_WIDTH = 1660;
const DIAGRAM_HEIGHT = 1000;
const NODE_WIDTH = 240;
const NODE_HEIGHT = 100;
const PRINT_MARGIN_INCHES = 0.5;
const PIXELS_PER_INCH = 96;

const nodes = [
  { id: "start", label: "User Request", x: 80, y: 80 },
  { id: "gateway", label: "API Gateway", x: 500, y: 80 },
  { id: "auth", label: "Authentication", x: 920, y: 80 },
  { id: "router", label: "Request Router", x: 1340, y: 80 },

  { id: "validation", label: "Input Validation", x: 80, y: 440 },
  { id: "service", label: "Core Service", x: 500, y: 440 },
  { id: "database", label: "Database", x: 920, y: 440 },
  { id: "cache", label: "Cache Layer", x: 1340, y: 440 },

  { id: "response", label: "Response Builder", x: 80, y: 800 },
  { id: "logging", label: "Audit Logging", x: 500, y: 800 },
  { id: "queue", label: "Message Queue", x: 920, y: 800 },
  { id: "end", label: "Client Response", x: 1340, y: 800 },
];

const edges = [
  ["start", "gateway"],
  ["gateway", "auth"],
  ["auth", "router"],
  ["validation", "service"],
  ["service", "database"],
  ["database", "cache"],
  ["response", "logging"],
  ["logging", "queue"],
  ["queue", "end"],
  ["start", "validation"],
  ["gateway", "service"],
  ["auth", "database"],
  ["router", "cache"],
  ["validation", "response"],
  ["service", "logging"],
  ["database", "queue"],
  ["cache", "end"],
  ["router", "queue"],
];

const paperDimensions = {
  A4: { width: 210, height: 297 },
  Letter: { width: 215.9, height: 279.4 },
};

function getNodeCenter(node) {
  return {
    x: node.x + NODE_WIDTH / 2,
    y: node.y + NODE_HEIGHT / 2,
  };
}

function getEdgeCoordinates(edge) {
  const source = nodes.find((node) => node.id === edge[0]);
  const target = nodes.find((node) => node.id === edge[1]);

  if (!source || !target) {
    return null;
  }

  const start = getNodeCenter(source);
  const end = getNodeCenter(target);

  return { start, end };
}

function getPrintPages(paperSize, orientation) {
  const dimensions = paperDimensions[paperSize];

  const pageWidthMm =
    orientation === "Landscape" ? dimensions.height : dimensions.width;

  const pageHeightMm =
    orientation === "Landscape" ? dimensions.width : dimensions.height;

  const printableWidth =
    (pageWidthMm / 25.4) * PIXELS_PER_INCH -
    PRINT_MARGIN_INCHES * 2 * PIXELS_PER_INCH;

  const printableHeight =
    (pageHeightMm / 25.4) * PIXELS_PER_INCH -
    PRINT_MARGIN_INCHES * 2 * PIXELS_PER_INCH;

  const columns = Math.ceil(DIAGRAM_WIDTH / printableWidth);
  const rows = Math.ceil(DIAGRAM_HEIGHT / printableHeight);

  const pages = [];

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      pages.push({
        number: pages.length + 1,
        x: column * printableWidth,
        y: row * printableHeight,
        width: printableWidth,
        height: printableHeight,
      });
    }
  }

  return {
    pages,
    printableWidth,
    printableHeight,
    pageWidthMm,
    pageHeightMm,
  };
}

function DiagramSvg({ viewBox, svgRef, pageLabel }) {
  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={viewBox}
      width="100%"
      height="100%"
      role="img"
      aria-label={pageLabel}
      preserveAspectRatio="xMinYMin meet"
      style={{
        display: "block",
        background: "#ffffff",
      }}
    >
      <defs>
        <marker
          id="diagram-arrow"
          markerWidth="10"
          markerHeight="10"
          refX="8"
          refY="3"
          orient="auto"
          markerUnits="strokeWidth"
        >
          <path d="M0,0 L0,6 L9,3 z" fill="#64748b" />
        </marker>
      </defs>

      {edges.map((edge) => {
        const coordinates = getEdgeCoordinates(edge);

        if (!coordinates) {
          return null;
        }

        return (
          <line
            key={`${edge[0]}-${edge[1]}`}
            x1={coordinates.start.x}
            y1={coordinates.start.y}
            x2={coordinates.end.x}
            y2={coordinates.end.y}
            stroke="#64748b"
            strokeWidth="3"
            markerEnd="url(#diagram-arrow)"
          />
        );
      })}

      {nodes.map((node) => (
        <g key={node.id}>
          <rect
            x={node.x}
            y={node.y}
            width={NODE_WIDTH}
            height={NODE_HEIGHT}
            rx="12"
            fill="#eff6ff"
            stroke="#2563eb"
            strokeWidth="3"
          />
          <text
            x={node.x + NODE_WIDTH / 2}
            y={node.y + NODE_HEIGHT / 2}
            textAnchor="middle"
            dominantBaseline="middle"
            fontFamily="Arial, sans-serif"
            fontSize="22"
            fontWeight="600"
            fill="#172554"
          >
            {node.label}
          </text>
        </g>
      ))}
    </svg>
  );
}

export function App() {
  const fullDiagramRef = useRef(null);

  const [paperSize, setPaperSize] = useState("A4");
  const [orientation, setOrientation] = useState("Portrait");
  const [exportMessage, setExportMessage] = useState("");

  const printLayout = useMemo(
    () => getPrintPages(paperSize, orientation),
    [paperSize, orientation],
  );

  function downloadSvg() {
    if (!fullDiagramRef.current) {
      setExportMessage("The diagram is not available for export.");
      return;
    }

    const svg = fullDiagramRef.current.cloneNode(true);

    svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    svg.setAttribute("width", String(DIAGRAM_WIDTH));
    svg.setAttribute("height", String(DIAGRAM_HEIGHT));
    svg.setAttribute("viewBox", `0 0 ${DIAGRAM_WIDTH} ${DIAGRAM_HEIGHT}`);

    const serialized = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([serialized], {
      type: "image/svg+xml;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = "diagram-export.svg";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();

    URL.revokeObjectURL(url);
    setExportMessage("SVG export completed.");
  }

  function printDiagram() {
    window.print();
  }

  const pageStyle = `
    @page {
        size: ${printLayout.pageWidthMm}mm ${printLayout.pageHeightMm}mm;
        margin: ${PRINT_MARGIN_INCHES}in;
    }

    @media print {
      body {
        margin: 0 !important;
        background: #ffffff !important;
      }

      .screen-only {
        display: none !important;
      }

      .print-pages {
        display: block !important;
        margin: 0 !important;
        padding: 0 !important;
      }

      .print-page {
        display: block !important;
        width: ${printLayout.printableWidth}px !important;
        height: ${printLayout.printableHeight}px !important;
        margin: 0 !important;
        padding: 0 !important;
        border: 0 !important;
        box-shadow: none !important;
        overflow: hidden !important;
        break-after: page;
        page-break-after: always;
      }

      .print-page:last-child {
        break-after: auto;
        page-break-after: auto;
      }

      .print-page svg {
        width: 100% !important;
        height: 100% !important;
      }
    }
  `;

  return (
    <main
      style={{
        minHeight: "100vh",
        padding: "28px",
        background: "#f1f5f9",
        color: "#172033",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <style>{pageStyle}</style>

      <div
        className="screen-only"
        style={{
          maxWidth: "1100px",
          margin: "0 auto 24px",
        }}
      >
        <header style={{ marginBottom: "24px" }}>
          <h1 style={{ margin: "0 0 8px", fontSize: "28px" }}>
            Diagram Export and Print Engine
          </h1>
          <p style={{ margin: 0, color: "#64748b" }}>
            Export the complete diagram or prepare it for multi-page printing.
          </p>
        </header>

        <section
          aria-label="Export controls"
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "end",
            gap: "16px",
            padding: "18px",
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "12px",
          }}
        >
          <label style={{ display: "grid", gap: "7px", fontWeight: 600 }}>
            Paper size
            <select
              aria-label="Paper size"
              value={paperSize}
              onChange={(event) => setPaperSize(event.target.value)}
              style={controlStyle}
            >
              <option value="A4">A4</option>
              <option value="Letter">Letter</option>
            </select>
          </label>

          <label style={{ display: "grid", gap: "7px", fontWeight: 600 }}>
            Orientation
            <select
              aria-label="Orientation"
              value={orientation}
              onChange={(event) => setOrientation(event.target.value)}
              style={controlStyle}
            >
              <option value="Portrait">Portrait</option>
              <option value="Landscape">Landscape</option>
            </select>
          </label>

          <button
            type="button"
            onClick={downloadSvg}
            style={primaryButtonStyle}
          >
            Export SVG
          </button>

          <button
            type="button"
            onClick={printDiagram}
            style={secondaryButtonStyle}
          >
            Print
          </button>

          <p
            aria-live="polite"
            style={{
              flexBasis: "100%",
              margin: 0,
              color: "#475569",
              fontSize: "13px",
            }}
          >
            {exportMessage}
          </p>
        </section>

        <section
          aria-label="Print summary"
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: "12px",
            flexWrap: "wrap",
            margin: "18px 0",
            padding: "16px",
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "10px",
          }}
        >
          <span>
            <strong>Pages:</strong> {printLayout.pages.length}
          </span>
          <span>
            <strong>Paper:</strong> {paperSize}
          </span>
          <span>
            <strong>Orientation:</strong> {orientation}
          </span>
          <span>
            <strong>Diagram:</strong> {DIAGRAM_WIDTH} × {DIAGRAM_HEIGHT}
          </span>
        </section>

        <section
          aria-label="Complete diagram"
          style={{
            padding: "16px",
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "12px",
            overflow: "auto",
          }}
        >
          <h2 style={{ margin: "0 0 12px", fontSize: "18px" }}>
            Complete diagram
          </h2>
          <div style={{ minWidth: "700px" }}>
            <DiagramSvg
              svgRef={fullDiagramRef}
              viewBox={`0 0 ${DIAGRAM_WIDTH} ${DIAGRAM_HEIGHT}`}
              pageLabel="Complete diagram preview"
            />
          </div>
        </section>

        <h2 style={{ margin: "24px 0 12px", fontSize: "20px" }}>
          Print preview
        </h2>
      </div>

      <section
        className="print-pages"
        aria-label="Print pages"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: "20px",
          maxWidth: "1100px",
          margin: "0 auto",
        }}
      >
        {printLayout.pages.map((page) => (
          <article
            key={page.number}
            className="print-page"
            aria-label={`Print page ${page.number}`}
            style={{
              width: "100%",
              aspectRatio: `${page.width} / ${page.height}`,
              boxSizing: "border-box",
              padding: "10px",
              background: "#ffffff",
              border: "1px solid #cbd5e1",
              borderRadius: "8px",
              boxShadow: "0 2px 8px rgba(15, 23, 42, 0.08)",
              overflow: "hidden",
            }}
          >
            <div
              className="screen-only"
              style={{
                marginBottom: "6px",
                color: "#475569",
                fontSize: "12px",
                fontWeight: 600,
              }}
            >
              Page {page.number} of {printLayout.pages.length}
            </div>

            <div style={{ height: "calc(100% - 20px)" }}>
              <DiagramSvg
                viewBox={`${page.x} ${page.y} ${page.width} ${page.height}`}
                pageLabel={`Diagram print page ${page.number}`}
              />
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}

const controlStyle = {
  minWidth: "140px",
  padding: "10px 12px",
  border: "1px solid #cbd5e1",
  borderRadius: "8px",
  background: "#ffffff",
  fontSize: "14px",
};

const primaryButtonStyle = {
  padding: "11px 16px",
  border: "1px solid #1d4ed8",
  borderRadius: "8px",
  background: "#1d4ed8",
  color: "#ffffff",
  cursor: "pointer",
  fontWeight: 600,
};

const secondaryButtonStyle = {
  padding: "11px 16px",
  border: "1px solid #cbd5e1",
  borderRadius: "8px",
  background: "#ffffff",
  color: "#172033",
  cursor: "pointer",
  fontWeight: 600,
};
