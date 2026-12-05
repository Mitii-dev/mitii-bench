import React, {
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

const INITIAL_CONTENT = `# Welcome to the editor

Select text and use the toolbar to format it.

You can write **bold text**, *italic text*, ~~strikethrough~~,
and \`inline code\`.

> Markdown makes writing structured content easy.

- Write content
- Apply formatting
- Preview the result

\`\`\`js
const greeting = "Hello, world!";
console.log(greeting);
\`\`\`

[Visit OpenAI](https://openai.com)`;

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeHref(value) {
  const destination = String(value || "").trim();

  if (destination.startsWith("#")) {
    return destination;
  }

  try {
    const parsed = new URL(destination, "https://local.invalid");
    if (["http:", "https:", "mailto:"].includes(parsed.protocol)) {
      return destination;
    }
  } catch {
    return null;
  }

  return null;
}

function renderInlineMarkdown(source) {
  let html = escapeHtml(source);
  const placeholders = [];

  const save = (content) => {
    const token = `@@INLINE_${placeholders.length}@@`;
    placeholders.push(content);
    return token;
  };

  html = html.replace(/`([^`\n]+)`/g, (_, code) =>
    save(`<code>${code}</code>`),
  );

  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, href) => {
    const safe = safeHref(href);
    return safe
      ? save(
          `<a href="${escapeHtml(safe)}" target="_blank" rel="noopener noreferrer">${label}</a>`,
        )
      : label;
  });

  html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/~~(.+?)~~/g, "<del>$1</del>");
  html = html.replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
  html = html.replace(/\n/g, "<br />");

  placeholders.forEach((content, index) => {
    html = html.replace(`@@INLINE_${index}@@`, content);
  });

  return html;
}

function renderMarkdown(source) {
  const lines = String(source).replace(/\r\n/g, "\n").split("\n");
  const output = [];
  let paragraph = [];
  let listType = null;
  let listItems = [];
  let codeLines = [];
  let inCode = false;

  const flushParagraph = () => {
    if (paragraph.length) {
      output.push(`<p>${renderInlineMarkdown(paragraph.join("\n"))}</p>`);
      paragraph = [];
    }
  };

  const flushList = () => {
    if (!listType) return;
    const tag = listType === "ordered" ? "ol" : "ul";
    output.push(
      `<${tag}>${listItems
        .map((item) => `<li>${renderInlineMarkdown(item)}</li>`)
        .join("")}</${tag}>`,
    );
    listType = null;
    listItems = [];
  };

  for (const line of lines) {
    if (line.trim().startsWith("```")) {
      flushParagraph();
      flushList();

      if (inCode) {
        output.push(
          `<pre><code>${escapeHtml(codeLines.join("\n"))}</code></pre>`,
        );
        codeLines = [];
        inCode = false;
      } else {
        inCode = true;
      }
      continue;
    }

    if (inCode) {
      codeLines.push(line);
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    const unordered = line.match(/^\s*[-*+]\s+(.+)$/);
    const ordered = line.match(/^\s*\d+\.\s+(.+)$/);
    const quote = line.match(/^>\s?(.*)$/);

    if (heading) {
      flushParagraph();
      flushList();
      const level = heading[1].length;
      output.push(`<h${level}>${renderInlineMarkdown(heading[2])}</h${level}>`);
    } else if (unordered || ordered) {
      flushParagraph();
      const nextType = unordered ? "unordered" : "ordered";
      if (listType && listType !== nextType) flushList();
      listType = nextType;
      listItems.push((unordered || ordered)[1]);
    } else if (quote) {
      flushParagraph();
      flushList();
      output.push(`<blockquote>${renderInlineMarkdown(quote[1])}</blockquote>`);
    } else if (!line.trim()) {
      flushParagraph();
      flushList();
    } else {
      flushList();
      paragraph.push(line);
    }
  }

  if (inCode) {
    output.push(`<pre><code>${escapeHtml(codeLines.join("\n"))}</code></pre>`);
  }

  flushParagraph();
  flushList();

  return output.join("");
}

const TOOLBAR = [
  {
    id: "format-bold",
    label: "Bold",
    symbol: "B",
    prefix: "**",
    suffix: "**",
    kind: "wrap",
  },
  {
    id: "format-italic",
    label: "Italic",
    symbol: "I",
    prefix: "*",
    suffix: "*",
    kind: "wrap",
  },
  {
    id: "format-strikethrough",
    label: "Strikethrough",
    symbol: "S",
    prefix: "~~",
    suffix: "~~",
    kind: "wrap",
  },
  {
    id: "format-inline-code",
    label: "Inline code",
    symbol: "</>",
    prefix: "`",
    suffix: "`",
    kind: "wrap",
  },
  {
    id: "format-heading",
    label: "Heading",
    symbol: "H",
    prefix: "## ",
    kind: "line",
  },
  {
    id: "format-unordered-list",
    label: "Bullet list",
    symbol: "•",
    prefix: "- ",
    kind: "line",
  },
  {
    id: "format-ordered-list",
    label: "Numbered list",
    symbol: "1.",
    prefix: "1. ",
    kind: "line",
  },
  {
    id: "format-blockquote",
    label: "Blockquote",
    symbol: "❝",
    prefix: "> ",
    kind: "line",
  },
  {
    id: "format-link",
    label: "Link",
    symbol: "↗",
    prefix: "[",
    suffix: "](https://example.com)",
    kind: "wrap",
  },
  {
    id: "format-code-block",
    label: "Code block",
    symbol: "{ }",
    prefix: "```\n",
    suffix: "\n```",
    kind: "wrap",
  },
];

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f4f6fb",
    color: "#182033",
    padding: "32px 20px",
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif",
  },
  shell: {
    maxWidth: 1200,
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
  title: {
    margin: 0,
    fontSize: 28,
    letterSpacing: "-0.8px",
  },
  subtitle: {
    color: "#68738a",
    margin: "6px 0 0",
    fontSize: 14,
  },
  panel: {
    background: "#fff",
    border: "1px solid #e1e6ef",
    borderRadius: 14,
    overflow: "hidden",
    minWidth: 0,
  },
  panelHeader: {
    padding: "14px 16px",
    borderBottom: "1px solid #e8ecf3",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  panelTitle: {
    margin: 0,
    fontSize: 14,
    fontWeight: 700,
  },
  toolbar: {
    display: "flex",
    gap: 6,
    flexWrap: "wrap",
    padding: 12,
    borderBottom: "1px solid #e8ecf3",
  },
  toolbarButton: {
    minWidth: 34,
    height: 34,
    padding: "0 9px",
    border: "1px solid #dce2ed",
    borderRadius: 7,
    background: "#fff",
    color: "#27344c",
    cursor: "pointer",
    fontWeight: 700,
  },
  editor: {
    display: "block",
    width: "100%",
    minHeight: 490,
    resize: "vertical",
    border: 0,
    outline: "none",
    padding: 18,
    boxSizing: "border-box",
    fontFamily: "ui-monospace, SFMono-Regular, Consolas, monospace",
    fontSize: 14,
    lineHeight: 1.7,
    color: "#202b40",
  },
  actionButton: {
    border: "1px solid #dce2ed",
    borderRadius: 7,
    padding: "7px 11px",
    background: "#fff",
    color: "#27344c",
    cursor: "pointer",
    fontWeight: 600,
  },
  preview: {
    padding: "18px 20px",
    minHeight: 490,
    lineHeight: 1.7,
    overflowWrap: "anywhere",
    color: "#27344c",
  },
  status: {
    color: "#758097",
    fontSize: 12,
  },
};

function App() {
  const [content, setContent] = useState(INITIAL_CONTENT);
  const [selection, setSelection] = useState({ start: 0, end: 0 });
  const [historyIndex, setHistoryIndex] = useState(0);
  const textareaRef = useRef(null);
  const historyRef = useRef([INITIAL_CONTENT]);
  const pendingSelectionRef = useRef(null);
  const savedSelectionRef = useRef({ start: 0, end: 0 });

  const previewHtml = useMemo(() => renderMarkdown(content), [content]);

  useLayoutEffect(() => {
    if (pendingSelectionRef.current && textareaRef.current) {
      const { start, end } = pendingSelectionRef.current;
      textareaRef.current.focus();
      textareaRef.current.setSelectionRange(start, end);
      setSelection({ start, end });
      savedSelectionRef.current = { start, end };
      pendingSelectionRef.current = null;
    }
  }, [content]);

  const commit = useCallback(
    (nextContent, nextSelection = null) => {
      if (nextContent === content) return;

      const nextHistory = historyRef.current.slice(0, historyIndex + 1);
      nextHistory.push(nextContent);

      if (nextHistory.length > 100) nextHistory.shift();

      historyRef.current = nextHistory;
      setHistoryIndex(nextHistory.length - 1);
      setContent(nextContent);

      if (nextSelection) {
        pendingSelectionRef.current = nextSelection;
      }
    },
    [content, historyIndex],
  );

  const handleChange = (event) => {
    const nextContent = event.target.value;
    const nextSelection = {
      start: event.target.selectionStart,
      end: event.target.selectionEnd,
    };

    commit(nextContent);
    savedSelectionRef.current = nextSelection;
    setSelection(nextSelection);
  };

  const rememberSelection = () => {
    const element = textareaRef.current;
    if (!element) return;

    const nextSelection = {
      start: element.selectionStart,
      end: element.selectionEnd,
    };

    savedSelectionRef.current = nextSelection;
    setSelection(nextSelection);
  };

  const applyFormat = (tool) => {
    const element = textareaRef.current;
    if (!element) return;

    const { start, end } = savedSelectionRef.current;
    const safeStart = Math.min(start, content.length);
    const safeEnd = Math.min(end, content.length);
    const selected = content.slice(safeStart, safeEnd);

    let nextContent;
    let nextSelection;

    if (tool.kind === "line") {
      const lineStart =
        content.lastIndexOf("\n", Math.max(0, safeStart - 1)) + 1;
      const lineEndIndex = content.indexOf("\n", safeEnd);
      const lineEnd = lineEndIndex === -1 ? content.length : lineEndIndex;
      const block = content.slice(lineStart, lineEnd);
      const formatted = block
        .split("\n")
        .map((line) => `${tool.prefix}${line}`)
        .join("\n");

      nextContent =
        content.slice(0, lineStart) + formatted + content.slice(lineEnd);
      nextSelection = {
        start: lineStart,
        end: lineStart + formatted.length,
      };
    } else {
      const replacement = `${tool.prefix}${selected}${tool.suffix}`;
      nextContent =
        content.slice(0, safeStart) + replacement + content.slice(safeEnd);

      if (selected) {
        nextSelection = {
          start: safeStart + tool.prefix.length,
          end: safeStart + tool.prefix.length + selected.length,
        };
      } else {
        const cursor = safeStart + tool.prefix.length;
        nextSelection = { start: cursor, end: cursor };
      }
    }

    commit(nextContent, nextSelection);
  };

  const undo = () => {
    if (historyIndex <= 0) return;
    const nextIndex = historyIndex - 1;
    const nextContent = historyRef.current[nextIndex];

    setHistoryIndex(nextIndex);
    setContent(nextContent);
    pendingSelectionRef.current = {
      start: nextContent.length,
      end: nextContent.length,
    };
  };

  const redo = () => {
    if (historyIndex >= historyRef.current.length - 1) return;
    const nextIndex = historyIndex + 1;
    const nextContent = historyRef.current[nextIndex];

    setHistoryIndex(nextIndex);
    setContent(nextContent);
    pendingSelectionRef.current = {
      start: nextContent.length,
      end: nextContent.length,
    };
  };

  const isActive = (tool) => {
    if (tool.kind !== "wrap" || !tool.suffix) return false;

    const { start, end } = selection;
    if (start === end) return false;

    return (
      content.slice(Math.max(0, start - tool.prefix.length), start) ===
        tool.prefix &&
      content.slice(end, end + tool.suffix.length) === tool.suffix
    );
  };

  return (
    <main style={styles.page} data-testid="rich-text-editor">
      <style>{`
        .rte-preview h1,.rte-preview h2,.rte-preview h3 { line-height:1.25; margin:1.1em 0 .55em; }
        .rte-preview p { margin:.7em 0; }
        .rte-preview blockquote { border-left:3px solid #9aa8c2; margin:1em 0; padding:2px 14px; color:#68738a; }
        .rte-preview pre { background:#172033; color:#e6edf8; border-radius:9px; padding:14px; overflow:auto; }
        .rte-preview code { font-family:ui-monospace,monospace; background:#edf0f6; padding:2px 5px; border-radius:4px; }
        .rte-preview pre code { background:transparent; padding:0; color:inherit; }
        .rte-preview a { color:#3759c7; text-decoration:underline; }
        .rte-preview ul,.rte-preview ol { padding-left:24px; }
        .rte-toolbar button:focus-visible,.rte-actions button:focus-visible { outline:3px solid #9bb5ff; outline-offset:2px; }
        @media(max-width:800px) {
          .rte-columns { grid-template-columns:1fr !important; }
          .rte-preview,.rte-editor-area { min-height:300px !important; }
        }
      `}</style>

      <div style={styles.shell}>
        <header style={styles.header}>
          <div>
            <h1 style={styles.title}>Writing Studio</h1>
            <p style={styles.subtitle}>
              Write in Markdown. Format, review, and preview as you go.
            </p>
          </div>

          <div className="rte-actions" style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              data-testid="history-undo"
              style={styles.actionButton}
              disabled={historyIndex === 0}
              onClick={undo}
              aria-label="Undo"
            >
              ↶ Undo
            </button>
            <button
              type="button"
              data-testid="history-redo"
              style={styles.actionButton}
              disabled={historyIndex >= historyRef.current.length - 1}
              onClick={redo}
              aria-label="Redo"
            >
              ↷ Redo
            </button>
          </div>
        </header>

        <section
          className="rte-columns"
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 18,
            alignItems: "start",
          }}
        >
          <section style={styles.panel} aria-label="Markdown editor">
            <div style={styles.panelHeader}>
              <h2 style={styles.panelTitle}>Editor</h2>
              <span style={styles.status}>{content.length} characters</span>
            </div>

            <div
              className="rte-toolbar"
              style={styles.toolbar}
              role="toolbar"
              aria-label="Text formatting"
            >
              {TOOLBAR.map((tool) => (
                <button
                  key={tool.id}
                  type="button"
                  data-testid={tool.id}
                  title={tool.label}
                  aria-label={tool.label}
                  aria-pressed={isActive(tool)}
                  style={{
                    ...styles.toolbarButton,
                    background: isActive(tool) ? "#e8edff" : "#fff",
                    borderColor: isActive(tool) ? "#8da4ed" : "#dce2ed",
                  }}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => applyFormat(tool)}
                >
                  {tool.symbol}
                </button>
              ))}
            </div>

            <div className="rte-editor-area">
              <textarea
                ref={textareaRef}
                data-testid="markdown-input"
                aria-label="Markdown content"
                value={content}
                onChange={handleChange}
                onSelect={rememberSelection}
                onKeyUp={rememberSelection}
                onMouseUp={rememberSelection}
                spellCheck="false"
                style={styles.editor}
                placeholder="Start writing in Markdown..."
              />
            </div>
          </section>

          <section style={styles.panel} aria-label="Markdown preview">
            <div style={styles.panelHeader}>
              <h2 style={styles.panelTitle}>Live preview</h2>
              <span style={styles.status}>Rendered Markdown</span>
            </div>

            <div
              className="rte-preview"
              data-testid="markdown-preview"
              style={styles.preview}
              dangerouslySetInnerHTML={{ __html: previewHtml }}
            />
          </section>
        </section>
      </div>
    </main>
  );
}

export { App };
export default App;
