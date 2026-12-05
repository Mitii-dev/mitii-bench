import React, { useMemo, useState } from "react";

const initialPages = [
  {
    id: "page-1",
    title: "Welcome to Acme",
    slug: "welcome",
    body: 'Welcome to Acme. Read our <a href="/about">about page</a> or <a href="/missing-guide">getting started guide</a>.',
    metaTitle: "Welcome to Acme",
    metaDescription: "Discover Acme and learn how our team helps customers.",
    canonical: "https://example.com/welcome",
    status: "Published",
  },
  {
    id: "page-2",
    title: "About Us",
    slug: "about",
    body: "Learn about our team, our mission, and the work we do.",
    metaTitle: "About Acme",
    metaDescription: "Meet the people and values behind Acme.",
    canonical: "https://example.com/about",
    status: "Draft",
  },
  {
    id: "page-3",
    title: "Getting Started",
    slug: "getting-started",
    body: "A practical introduction to using Acme.",
    metaTitle: "Getting Started with Acme",
    metaDescription: "Follow this guide to get started with Acme.",
    canonical: "https://example.com/getting-started",
    status: "In Review",
  },
];

const templates = [
  {
    id: "article",
    name: "Editorial Article",
    description: "A structured article with an introduction and sections.",
    body: "## Introduction\n\nStart with a concise introduction.\n\n## Main content\n\nExplain the key information.\n\n## Conclusion\n\nSummarize the important points.",
  },
  {
    id: "landing",
    name: "Landing Page",
    description: "A focused page for a product or campaign.",
    body: "## Make an impact\n\nDescribe the main value proposition.\n\n## Benefits\n\nExplain the benefits for your audience.\n\n## Get started\n\nAdd a clear next step.",
  },
  {
    id: "announcement",
    name: "Announcement",
    description: "A short format for company and product updates.",
    body: "## Announcement\n\nShare what is new.\n\n## What this means\n\nExplain the impact for readers.\n\n## More information\n\nProvide the next steps.",
  },
];

const initialRedirects = [
  { id: "redirect-1", from: "/old-home", to: "/welcome", status: "Active" },
];

const initialRevisions = {
  "page-1": [
    {
      id: "REV-001",
      label: "Initial published version",
      savedAt: "Earlier today",
      snapshot: initialPages[0],
    },
  ],
  "page-2": [],
  "page-3": [],
};

const fieldStyle = {
  width: "100%",
  boxSizing: "border-box",
  padding: "10px 11px",
  border: "1px solid #cbd5e1",
  borderRadius: 7,
  font: "inherit",
  background: "#fff",
  color: "#172033",
};

const buttonStyle = {
  padding: "9px 13px",
  border: "1px solid #cbd5e1",
  borderRadius: 7,
  background: "#fff",
  color: "#172033",
  cursor: "pointer",
  font: "inherit",
};

const primaryButton = {
  ...buttonStyle,
  background: "#243b65",
  color: "#fff",
  borderColor: "#243b65",
};

const panelStyle = {
  background: "#fff",
  border: "1px solid #e2e8f0",
  borderRadius: 10,
  padding: 16,
  minWidth: 0,
};

const labelStyle = {
  display: "block",
  fontSize: 13,
  fontWeight: 600,
  marginBottom: 6,
  color: "#334155",
};

function Field({
  label,
  value,
  onChange,
  multiline = false,
  rows = 3,
  ...props
}) {
  const id =
    props.id || `field-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  return (
    <div style={{ marginBottom: 13 }}>
      <label htmlFor={id} style={labelStyle}>
        {label}
      </label>
      {multiline ? (
        <textarea
          id={id}
          rows={rows}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          style={{ ...fieldStyle, resize: "vertical" }}
          {...props}
        />
      ) : (
        <input
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          style={fieldStyle}
          {...props}
        />
      )}
    </div>
  );
}

function StatusPill({ status }) {
  const colors = {
    Draft: ["#f1f5f9", "#475569"],
    "In Review": ["#fef3c7", "#92400e"],
    Scheduled: ["#dbeafe", "#1d4ed8"],
    Published: ["#dcfce7", "#166534"],
  };
  const [background, color] = colors[status] || colors.Draft;
  return (
    <span
      style={{
        display: "inline-block",
        padding: "4px 8px",
        borderRadius: 20,
        background,
        color,
        fontSize: 12,
        fontWeight: 700,
      }}
    >
      {status}
    </span>
  );
}

function getInternalLinks(body) {
  const links = [];
  const pattern = /<a\b[^>]*href=["'](\/[^"']*)["'][^>]*>(.*?)<\/a>/gi;
  let match;
  while ((match = pattern.exec(body)) !== null) {
    links.push({
      href: match[1].split(/[?#]/)[0],
      text: match[2].replace(/<[^>]*>/g, "").trim() || match[1],
    });
  }
  return links;
}

function validatePage(page, brokenLinks) {
  const errors = [];
  const warnings = [];

  if (!page.title.trim()) errors.push("Page title is required.");
  if (!page.slug.trim()) {
    errors.push("Page slug is required.");
  } else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(page.slug)) {
    errors.push("Slug must use lowercase letters, numbers, and hyphens only.");
  }

  if (!page.body.replace(/<[^>]*>/g, "").trim()) {
    errors.push("Body content is required.");
  }
  if (!page.metaTitle.trim()) errors.push("Meta title is required.");
  if (!page.metaDescription.trim())
    errors.push("Meta description is required.");

  if (page.metaTitle.length > 60) {
    warnings.push(
      `Meta title is ${page.metaTitle.length} characters; recommended maximum is 60.`,
    );
  }
  if (page.metaDescription.length > 160) {
    warnings.push(
      `Meta description is ${page.metaDescription.length} characters; recommended maximum is 160.`,
    );
  }
  if (brokenLinks.length) {
    errors.push(
      `${brokenLinks.length} broken internal link${brokenLinks.length === 1 ? "" : "s"} found.`,
    );
  }

  return { errors, warnings };
}

export function App() {
  const [pages, setPages] = useState(initialPages);
  const [selectedId, setSelectedId] = useState("page-1");
  const [draft, setDraft] = useState({ ...initialPages[0] });
  const [savedDraft, setSavedDraft] = useState({ ...initialPages[0] });
  const [revisions, setRevisions] = useState(initialRevisions);
  const [redirects, setRedirects] = useState(initialRedirects);
  const [redirectFrom, setRedirectFrom] = useState("");
  const [redirectTo, setRedirectTo] = useState("");
  const [redirectError, setRedirectError] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState("");
  const [scheduleAt, setScheduleAt] = useState("");
  const [scheduleError, setScheduleError] = useState("");
  const [notice, setNotice] = useState("");
  const [revisionSequence, setRevisionSequence] = useState(2);

  const selectedPage = pages.find((page) => page.id === selectedId) || pages[0];
  const isDirty = JSON.stringify(draft) !== JSON.stringify(savedDraft);

  const existingSlugs = useMemo(
    () => new Set(pages.map((page) => `/${page.slug}`)),
    [pages],
  );

  const internalLinks = useMemo(
    () => getInternalLinks(draft.body),
    [draft.body],
  );
  const brokenLinks = internalLinks.filter(
    (link) => !existingSlugs.has(link.href),
  );
  const validation = useMemo(
    () => validatePage(draft, brokenLinks),
    [draft, brokenLinks],
  );

  const pageRevisions = revisions[selectedId] || [];

  function updateDraft(field, value) {
    setDraft((current) => ({ ...current, [field]: value }));
    setNotice("");
  }

  function selectPage(page) {
    if (
      isDirty &&
      !window.confirm("Discard unsaved changes and open another page?")
    ) {
      return;
    }
    setSelectedId(page.id);
    setDraft({ ...page });
    setSavedDraft({ ...page });
    setSelectedTemplate("");
    setNotice("");
    setScheduleError("");
  }

  function savePage() {
    const snapshot = { ...draft };
    const revision = {
      id: `REV-${String(revisionSequence).padStart(3, "0")}`,
      label: `Saved revision ${revisionSequence - 1}`,
      savedAt: new Date().toLocaleString(),
      snapshot,
    };

    setPages((current) =>
      current.map((page) => (page.id === selectedId ? { ...snapshot } : page)),
    );
    setSavedDraft(snapshot);
    setRevisions((current) => ({
      ...current,
      [selectedId]: [revision, ...(current[selectedId] || [])],
    }));
    setRevisionSequence((current) => current + 1);
    setNotice("Changes saved and revision created.");
  }

  function applyTemplate(template) {
    setDraft((current) => ({ ...current, body: template.body }));
    setSelectedTemplate(template.id);
    setNotice(
      `${template.name} applied. Save your changes to create a revision.`,
    );
  }

  function restoreRevision(revision) {
    setDraft({ ...revision.snapshot });
    setNotice(`${revision.id} restored. Save to keep this version.`);
  }

  function addRedirect(event) {
    event.preventDefault();
    const from = redirectFrom.trim();
    const to = redirectTo.trim();

    if (!from || !to) {
      setRedirectError("Both source and destination paths are required.");
      return;
    }
    if (!from.startsWith("/") || !to.startsWith("/")) {
      setRedirectError("Both paths must start with /.");
      return;
    }
    if (from === to) {
      setRedirectError("Source and destination paths must be different.");
      return;
    }
    if (redirects.some((redirect) => redirect.from === from)) {
      setRedirectError("A redirect with this source path already exists.");
      return;
    }

    setRedirects((current) => [
      ...current,
      { id: `redirect-${Date.now()}`, from, to, status: "Active" },
    ]);
    setRedirectFrom("");
    setRedirectTo("");
    setRedirectError("");
    setNotice("Redirect added.");
  }

  function submitForReview() {
    if (validation.errors.length) {
      setNotice(
        "Resolve blocking validation errors before submitting for review.",
      );
      return;
    }
    updatePageStatus("In Review");
    setNotice("Page submitted for review.");
  }

  function updatePageStatus(status) {
    const updatedPage = { ...draft, status };
    setDraft(updatedPage);
    setSavedDraft(updatedPage);
    setPages((current) =>
      current.map((page) => (page.id === selectedId ? updatedPage : page)),
    );
  }

  function schedulePage() {
    setScheduleError("");
    const timestamp = new Date(scheduleAt).getTime();
    if (!scheduleAt || !Number.isFinite(timestamp) || timestamp <= Date.now()) {
      setScheduleError("Choose a valid future date and time.");
      return;
    }
    if (validation.errors.length) {
      setScheduleError("Resolve blocking validation errors before scheduling.");
      return;
    }
    updatePageStatus("Scheduled");
    setNotice(`Page scheduled for ${new Date(timestamp).toLocaleString()}.`);
  }

  function publishPage() {
    if (validation.errors.length) {
      setNotice("Publishing blocked. Resolve all blocking errors first.");
      return;
    }
    updatePageStatus("Published");
    setNotice("Page published locally.");
  }

  const headingStyle = { margin: "0 0 12px", fontSize: 17, color: "#172033" };
  const smallText = { fontSize: 12, color: "#64748b" };

  return (
    <main
      data-testid="content-management-workspace"
      style={{
        minHeight: "100vh",
        background: "#f4f6fa",
        color: "#172033",
        fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif",
        padding: 20,
        boxSizing: "border-box",
      }}
    >
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
          margin: "0 auto 20px",
          maxWidth: 1440,
        }}
      >
        <div>
          <div
            style={{
              fontSize: 12,
              color: "#64748b",
              fontWeight: 700,
              letterSpacing: 1,
            }}
          >
            ACME / CONTENT STUDIO
          </div>
          <h1 style={{ margin: "5px 0", fontSize: 27 }}>Content Management</h1>
          <div style={smallText}>
            Manage pages, metadata, revisions, and publishing.
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {isDirty && (
            <span style={{ color: "#b45309", fontSize: 13 }}>
              Unsaved changes
            </span>
          )}
          <StatusPill status={draft.status} />
          <button type="button" style={primaryButton} onClick={savePage}>
            Save changes
          </button>
        </div>
      </header>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(190px, 240px) minmax(0, 1fr)",
          gap: 16,
          maxWidth: 1440,
          margin: "0 auto",
          alignItems: "start",
        }}
      >
        <aside style={panelStyle}>
          <h2 style={headingStyle}>Pages</h2>
          <div style={{ display: "grid", gap: 7 }}>
            {pages.map((page) => (
              <button
                type="button"
                key={page.id}
                onClick={() => selectPage(page)}
                aria-pressed={selectedId === page.id}
                style={{
                  textAlign: "left",
                  padding: 10,
                  borderRadius: 7,
                  border:
                    selectedId === page.id
                      ? "1px solid #526b99"
                      : "1px solid #e2e8f0",
                  background: selectedId === page.id ? "#eff4ff" : "#fff",
                  cursor: "pointer",
                  color: "#172033",
                }}
              >
                <strong style={{ display: "block", fontSize: 13 }}>
                  {page.title}
                </strong>
                <span style={smallText}>/{page.slug}</span>
                <div style={{ marginTop: 7 }}>
                  <StatusPill status={page.status} />
                </div>
              </button>
            ))}
          </div>
          <div
            style={{
              marginTop: 20,
              borderTop: "1px solid #e2e8f0",
              paddingTop: 14,
            }}
          >
            <div style={smallText}>WORKSPACE SUMMARY</div>
            <div style={{ marginTop: 8, fontSize: 13 }}>
              {pages.length} pages
            </div>
            <div style={{ fontSize: 13 }}>
              {pages.filter((page) => page.status === "Published").length}{" "}
              published
            </div>
            <div style={{ fontSize: 13 }}>
              {pages.filter((page) => page.status === "Draft").length} drafts
            </div>
          </div>
        </aside>

        <div style={{ display: "grid", gap: 16, minWidth: 0 }}>
          <section data-testid="page-editor" style={panelStyle}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 8,
              }}
            >
              <h2 style={headingStyle}>Page editor</h2>
              <span style={smallText}>
                {isDirty ? "Editing unsaved version" : "All changes saved"}
              </span>
            </div>
            <Field
              label="Page title"
              value={draft.title}
              onChange={(value) => updateDraft("title", value)}
            />
            <Field
              label="URL slug"
              value={draft.slug}
              onChange={(value) => updateDraft("slug", value)}
            />
            <Field
              label="Page body"
              value={draft.body}
              onChange={(value) => updateDraft("body", value)}
              multiline
              rows={8}
            />
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button type="button" style={primaryButton} onClick={savePage}>
                Save and create revision
              </button>
              <button
                type="button"
                style={buttonStyle}
                onClick={() => {
                  setDraft({ ...savedDraft });
                  setNotice("Unsaved changes discarded.");
                }}
                disabled={!isDirty}
              >
                Discard changes
              </button>
            </div>
          </section>

          <section data-testid="template-library" style={panelStyle}>
            <h2 style={headingStyle}>Reusable templates</h2>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                gap: 10,
              }}
            >
              {templates.map((template) => (
                <article
                  key={template.id}
                  style={{
                    border:
                      selectedTemplate === template.id
                        ? "2px solid #526b99"
                        : "1px solid #e2e8f0",
                    borderRadius: 8,
                    padding: 12,
                    background:
                      selectedTemplate === template.id ? "#f4f7ff" : "#fff",
                  }}
                >
                  <strong>{template.name}</strong>
                  <p style={{ ...smallText, minHeight: 32 }}>
                    {template.description}
                  </p>
                  <button
                    type="button"
                    style={buttonStyle}
                    onClick={() => applyTemplate(template)}
                  >
                    Apply template
                  </button>
                  {selectedTemplate === template.id && (
                    <div style={{ ...smallText, marginTop: 7 }}>
                      Selected template
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>

          <section style={panelStyle}>
            <h2 style={headingStyle}>SEO metadata</h2>
            <Field
              label="Meta title"
              value={draft.metaTitle}
              onChange={(value) => updateDraft("metaTitle", value)}
            />
            <div style={{ ...smallText, marginTop: -8, marginBottom: 12 }}>
              {draft.metaTitle.length}/60 characters
              {draft.metaTitle.length > 60 ? " · Above recommended limit" : ""}
            </div>
            <Field
              label="Meta description"
              value={draft.metaDescription}
              onChange={(value) => updateDraft("metaDescription", value)}
              multiline
              rows={3}
            />
            <div style={{ ...smallText, marginTop: -8, marginBottom: 12 }}>
              {draft.metaDescription.length}/160 characters
              {draft.metaDescription.length > 160
                ? " · Above recommended limit"
                : ""}
            </div>
            <Field
              label="Canonical URL"
              value={draft.canonical}
              onChange={(value) => updateDraft("canonical", value)}
            />
            <div
              data-testid="seo-preview"
              style={{
                border: "1px solid #e2e8f0",
                borderRadius: 8,
                padding: 14,
                background: "#fbfdff",
              }}
            >
              <div style={{ color: "#1a5e32", fontSize: 12 }}>
                example.com › {draft.slug || "page-slug"}
              </div>
              <div style={{ color: "#1a0dab", fontSize: 19, margin: "5px 0" }}>
                {draft.metaTitle || "Meta title preview"}
              </div>
              <p style={{ color: "#475569", fontSize: 13, margin: 0 }}>
                {draft.metaDescription ||
                  "Your meta description preview will appear here."}
              </p>
            </div>
          </section>

          <section data-testid="internal-link-audit" style={panelStyle}>
            <h2 style={headingStyle}>Internal-link audit</h2>
            <div style={smallText}>
              {internalLinks.length} internal links checked ·{" "}
              {brokenLinks.length} unresolved
            </div>
            {internalLinks.length === 0 ? (
              <p style={smallText}>No internal links found in this page.</p>
            ) : (
              <ul style={{ paddingLeft: 20, marginBottom: 0 }}>
                {internalLinks.map((link, index) => {
                  const broken = brokenLinks.some(
                    (item) =>
                      item.href === link.href && item.text === link.text,
                  );
                  return (
                    <li
                      key={`${link.href}-${index}`}
                      style={{ margin: "8px 0", fontSize: 13 }}
                    >
                      <strong>{link.text}</strong> — <code>{link.href}</code>{" "}
                      <span
                        style={{
                          color: broken ? "#b91c1c" : "#15803d",
                          fontWeight: 700,
                        }}
                      >
                        {broken ? "Broken target" : "Resolved"}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section data-testid="redirect-manager" style={panelStyle}>
            <h2 style={headingStyle}>Redirect manager</h2>
            <form onSubmit={addRedirect}>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr auto",
                  gap: 8,
                  alignItems: "end",
                }}
              >
                <Field
                  label="Source path"
                  value={redirectFrom}
                  onChange={setRedirectFrom}
                  placeholder="/old-path"
                />
                <Field
                  label="Destination path"
                  value={redirectTo}
                  onChange={setRedirectTo}
                  placeholder="/new-path"
                />
                <button
                  type="submit"
                  style={{ ...primaryButton, marginBottom: 13 }}
                >
                  Add redirect
                </button>
              </div>
            </form>
            {redirectError && (
              <p role="alert" style={{ color: "#b91c1c", fontSize: 13 }}>
                {redirectError}
              </p>
            )}
            {redirects.length === 0 ? (
              <p style={smallText}>No redirects configured.</p>
            ) : (
              <div style={{ display: "grid", gap: 7 }}>
                {redirects.map((redirect) => (
                  <div
                    key={redirect.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 8,
                      padding: 9,
                      border: "1px solid #e2e8f0",
                      borderRadius: 7,
                      fontSize: 13,
                    }}
                  >
                    <span>
                      <code>{redirect.from}</code> → <code>{redirect.to}</code>
                    </span>
                    <span
                      style={{ display: "flex", alignItems: "center", gap: 10 }}
                    >
                      <StatusPill status="Published" />
                      <button
                        type="button"
                        style={buttonStyle}
                        aria-label={`Delete redirect ${redirect.from}`}
                        onClick={() =>
                          setRedirects((current) =>
                            current.filter((item) => item.id !== redirect.id),
                          )
                        }
                      >
                        Delete
                      </button>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section data-testid="revision-history" style={panelStyle}>
            <h2 style={headingStyle}>Revision history</h2>
            {pageRevisions.length === 0 ? (
              <p style={smallText}>
                No saved revisions yet. Save this page to create the first
                revision.
              </p>
            ) : (
              <div style={{ display: "grid", gap: 8 }}>
                {pageRevisions.map((revision) => (
                  <div
                    key={revision.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 8,
                      borderBottom: "1px solid #edf0f4",
                      paddingBottom: 8,
                    }}
                  >
                    <div>
                      <strong style={{ fontSize: 13 }}>
                        {revision.id} · {revision.label}
                      </strong>
                      <div style={smallText}>{revision.savedAt}</div>
                    </div>
                    <button
                      type="button"
                      style={buttonStyle}
                      onClick={() => restoreRevision(revision)}
                    >
                      Restore revision
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section data-testid="publishing-status" style={panelStyle}>
            <h2 style={headingStyle}>Publishing workflow</h2>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                flexWrap: "wrap",
                marginBottom: 14,
              }}
            >
              <span style={{ fontSize: 13 }}>Current status:</span>
              <StatusPill status={draft.status} />
            </div>
            <div
              style={{
                display: "flex",
                gap: 8,
                flexWrap: "wrap",
                marginBottom: 14,
              }}
            >
              <button
                type="button"
                style={buttonStyle}
                onClick={submitForReview}
              >
                Submit for review
              </button>
              <button type="button" style={primaryButton} onClick={publishPage}>
                Publish now
              </button>
            </div>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                schedulePage();
              }}
            >
              <Field
                label="Schedule date and time"
                type="datetime-local"
                value={scheduleAt}
                onChange={setScheduleAt}
              />
              <button type="submit" style={buttonStyle}>
                Schedule publishing
              </button>
            </form>
            {scheduleError && (
              <p role="alert" style={{ color: "#b91c1c", fontSize: 13 }}>
                {scheduleError}
              </p>
            )}
          </section>

          <section data-testid="content-validation" style={panelStyle}>
            <h2 style={headingStyle}>Content validation</h2>
            <div
              style={{
                display: "flex",
                gap: 8,
                flexWrap: "wrap",
                marginBottom: 10,
              }}
            >
              <span
                style={{
                  color: validation.errors.length ? "#b91c1c" : "#15803d",
                  fontWeight: 700,
                  fontSize: 13,
                }}
              >
                {validation.errors.length} blocking error(s)
              </span>
              <span
                style={{
                  color: validation.warnings.length ? "#b45309" : "#15803d",
                  fontWeight: 700,
                  fontSize: 13,
                }}
              >
                {validation.warnings.length} SEO warning(s)
              </span>
            </div>
            {validation.errors.length === 0 &&
              validation.warnings.length === 0 && (
                <p style={{ color: "#15803d", fontSize: 13 }}>
                  All content checks passed.
                </p>
              )}
            {validation.errors.map((error) => (
              <p
                key={error}
                role="alert"
                style={{ color: "#b91c1c", fontSize: 13, margin: "6px 0" }}
              >
                Error: {error}
              </p>
            ))}
            {validation.warnings.map((warning) => (
              <p
                key={warning}
                style={{ color: "#b45309", fontSize: 13, margin: "6px 0" }}
              >
                Warning: {warning}
              </p>
            ))}
          </section>

          {notice && (
            <div
              role="status"
              style={{
                background: "#eff6ff",
                border: "1px solid #bfdbfe",
                borderRadius: 8,
                padding: 12,
                color: "#1e40af",
                fontSize: 13,
              }}
            >
              {notice}
            </div>
          )}
        </div>
      </div>

      <style>{`
        @media (max-width: 760px) {
          main > div { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </main>
  );
}
