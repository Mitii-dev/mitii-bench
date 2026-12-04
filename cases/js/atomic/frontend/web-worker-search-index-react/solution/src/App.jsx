import { useEffect, useRef, useState } from "react";

const INITIAL_DOCUMENTS = [
  {
    id: "doc-1",
    title: "React Workers",
    content: "Web Workers keep React interfaces responsive.",
  },
  {
    id: "doc-2",
    title: "Search Indexing",
    content: "An inverted index maps searchable terms to documents.",
  },
  {
    id: "doc-3",
    title: "JavaScript Performance",
    content: "JavaScript workers support background processing.",
  },
  {
    id: "doc-4",
    title: "Frontend Architecture",
    content: "React applications can use workers for expensive tasks.",
  },
];

export function App() {
  const workerRef = useRef(null);
  const requestCounter = useRef(0);
  const activeBuildRef = useRef(null);

  const [status, setStatus] = useState("Not built");
  const [progress, setProgress] = useState(0);
  const [isBuilding, setIsBuilding] = useState(false);
  const [isBuilt, setIsBuilt] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [documentId, setDocumentId] = useState("");
  const [documentTitle, setDocumentTitle] = useState("");
  const [documentContent, setDocumentContent] = useState("");

  useEffect(() => {
    const worker = new Worker(new URL("./search.worker.js", import.meta.url), {
      type: "module",
    });

    workerRef.current = worker;

    worker.onmessage = (event) => {
      const message = event.data;

      if (
        message.type === "progress" ||
        message.type === "built" ||
        message.type === "cancelled"
      ) {
        if (message.requestId !== activeBuildRef.current) {
          return;
        }
      }

      switch (message.type) {
        case "progress":
          setProgress(message.progress);
          setStatus(`Building index: ${message.progress}%`);
          break;

        case "built":
          activeBuildRef.current = null;
          setIsBuilding(false);
          setIsBuilt(true);
          setProgress(100);
          setStatus(`Index ready: ${message.count} documents`);
          setError("");
          break;

        case "cancelled":
          activeBuildRef.current = null;
          setIsBuilding(false);
          setStatus("Build cancelled");
          break;

        case "results":
          setResults(message.results);
          break;

        case "updated":
          setStatus(`Updated document: ${message.documentId}`);
          setError("");
          break;

        case "error":
          if (message.requestId === activeBuildRef.current) {
            activeBuildRef.current = null;
            setIsBuilding(false);
          }

          setError(message.error);
          setStatus("Worker error");
          break;

        default:
          break;
      }
    };

    worker.onerror = (event) => {
      activeBuildRef.current = null;
      setIsBuilding(false);
      setError(event.message || "The search worker failed.");
      setStatus("Worker error");
    };

    return () => {
      worker.terminate();
      workerRef.current = null;
      activeBuildRef.current = null;
    };
  }, []);

  function nextRequestId() {
    requestCounter.current += 1;
    return `request-${requestCounter.current}`;
  }

  function buildIndex() {
    if (!workerRef.current || isBuilding) return;

    const requestId = nextRequestId();

    activeBuildRef.current = requestId;
    setIsBuilding(true);
    setIsBuilt(false);
    setProgress(0);
    setResults([]);
    setError("");
    setStatus("Building index...");

    workerRef.current.postMessage({
      type: "build",
      requestId,
      documents: INITIAL_DOCUMENTS,
    });
  }

  function cancelBuild() {
    const requestId = activeBuildRef.current;

    if (!requestId || !workerRef.current) return;

    workerRef.current.postMessage({
      type: "cancel",
      requestId,
    });
  }

  function searchDocuments() {
    if (!isBuilt || !workerRef.current) return;

    workerRef.current.postMessage({
      type: "search",
      requestId: nextRequestId(),
      query,
    });
  }

  function updateDocument() {
    if (
      !isBuilt ||
      !workerRef.current ||
      !documentId.trim() ||
      !documentTitle.trim() ||
      !documentContent.trim()
    ) {
      return;
    }

    setError("");
    setResults([]);

    workerRef.current.postMessage({
      type: "update",
      requestId: nextRequestId(),
      document: {
        id: documentId.trim(),
        title: documentTitle.trim(),
        content: documentContent.trim(),
      },
    });
  }

  return (
    <main
      style={{
        maxWidth: 760,
        margin: "40px auto",
        padding: 24,
        fontFamily: "Arial, sans-serif",
        color: "#202938",
      }}
    >
      <h1>Worker Search Index Builder</h1>
      <p>
        Build and update a searchable document index without blocking the main
        thread.
      </p>

      <section>
        <h2>Index builder</h2>

        <button
          data-testid="build-index"
          onClick={buildIndex}
          disabled={isBuilding}
        >
          Build index
        </button>

        <button
          data-testid="cancel-build"
          onClick={cancelBuild}
          disabled={!isBuilding}
          style={{ marginLeft: 8 }}
        >
          Cancel build
        </button>

        <progress
          data-testid="build-progress"
          value={progress}
          max="100"
          style={{ display: "block", width: "100%", marginTop: 16 }}
        />

        <p data-testid="build-status" role="status">
          {status}
        </p>
      </section>

      <section style={{ marginTop: 28 }}>
        <h2>Search documents</h2>

        <input
          data-testid="search-input"
          aria-label="Search query"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Enter search terms"
          disabled={!isBuilt}
        />

        <button
          data-testid="search-button"
          onClick={searchDocuments}
          disabled={!isBuilt}
          style={{ marginLeft: 8 }}
        >
          Search
        </button>

        <div data-testid="search-results" aria-live="polite">
          {results.map((document) => (
            <article
              key={document.id}
              data-testid="search-result"
              style={{
                border: "1px solid #d7dce2",
                borderRadius: 8,
                padding: 12,
                marginTop: 10,
              }}
            >
              <h3>{document.title}</h3>
              <p>{document.content}</p>
              <small>Score: {document.score}</small>
            </article>
          ))}

          {isBuilt && query.trim() && results.length === 0 && (
            <p>No matching documents.</p>
          )}
        </div>
      </section>

      <section style={{ marginTop: 28 }}>
        <h2>Add or update a document</h2>

        <input
          data-testid="document-id"
          aria-label="Document ID"
          value={documentId}
          onChange={(event) => setDocumentId(event.target.value)}
          placeholder="Document ID"
          disabled={!isBuilt}
        />

        <input
          data-testid="document-title"
          aria-label="Document title"
          value={documentTitle}
          onChange={(event) => setDocumentTitle(event.target.value)}
          placeholder="Document title"
          disabled={!isBuilt}
          style={{ display: "block", marginTop: 8 }}
        />

        <textarea
          data-testid="document-content"
          aria-label="Document content"
          value={documentContent}
          onChange={(event) => setDocumentContent(event.target.value)}
          placeholder="Document content"
          disabled={!isBuilt}
          rows={3}
          style={{
            display: "block",
            width: "100%",
            marginTop: 8,
          }}
        />

        <button
          data-testid="update-document"
          onClick={updateDocument}
          disabled={
            !isBuilt ||
            !documentId.trim() ||
            !documentTitle.trim() ||
            !documentContent.trim()
          }
          style={{ marginTop: 8 }}
        >
          Add / Update document
        </button>
      </section>

      {error && (
        <p
          data-testid="worker-error"
          role="alert"
          style={{ color: "#b42318", marginTop: 20 }}
        >
          {error}
        </p>
      )}
    </main>
  );
}
