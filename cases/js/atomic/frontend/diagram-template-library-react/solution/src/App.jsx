import React, { useMemo, useState } from "react";

const INITIAL_TEMPLATES = [
  {
    id: "flowchart-1",
    name: "Basic Flowchart",
    description: "A simple workflow from start to completion.",
    category: "Flowchart",
    nodes: ["Start", "Process", "Decision", "End"],
    connections: ["Start -> Process", "Process -> Decision", "Decision -> End"],
  },
  {
    id: "architecture-1",
    name: "Service Architecture",
    description: "A client, service, and database architecture.",
    category: "Architecture",
    nodes: ["Client", "API Service", "Database"],
    connections: ["Client -> API Service", "API Service -> Database"],
  },
  {
    id: "process-1",
    name: "User Onboarding",
    description: "A process for registering and activating a user.",
    category: "Process",
    nodes: ["Registration", "Verification", "Profile Setup", "Active"],
    connections: [
      "Registration -> Verification",
      "Verification -> Profile Setup",
      "Profile Setup -> Active",
    ],
  },
  {
    id: "network-1",
    name: "Network Topology",
    description: "A gateway connected to servers and devices.",
    category: "Network",
    nodes: ["Gateway", "Server", "Workstation", "Printer"],
    connections: [
      "Gateway -> Server",
      "Gateway -> Workstation",
      "Gateway -> Printer",
    ],
  },
];

const CATEGORIES = ["Flowchart", "Architecture", "Process", "Network"];

const styles = {
  page: {
    minHeight: "100vh",
    padding: "36px 20px",
    background: "#f5f7fb",
    color: "#172033",
    fontFamily: "Inter, system-ui, sans-serif",
  },
  container: {
    maxWidth: 1100,
    margin: "0 auto",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 16,
    flexWrap: "wrap",
    marginBottom: 28,
  },
  title: {
    margin: 0,
    fontSize: 30,
  },
  subtitle: {
    color: "#667085",
    marginTop: 7,
    fontSize: 14,
  },
  panel: {
    background: "#fff",
    border: "1px solid #e5e9f2",
    borderRadius: 13,
    padding: 20,
    marginBottom: 22,
  },
  sectionTitle: {
    fontSize: 18,
    margin: "0 0 16px",
  },
  button: {
    border: 0,
    borderRadius: 8,
    padding: "10px 15px",
    background: "#4f46e5",
    color: "#fff",
    fontWeight: 650,
    cursor: "pointer",
  },
  secondaryButton: {
    border: "1px solid #d8deea",
    borderRadius: 8,
    padding: "9px 12px",
    background: "#fff",
    color: "#344054",
    fontWeight: 600,
    cursor: "pointer",
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    border: "1px solid #d8deea",
    borderRadius: 8,
    padding: "11px 12px",
    fontSize: 14,
  },
  field: {
    marginTop: 7,
    marginBottom: 15,
  },
  label: {
    display: "block",
    fontSize: 13,
    fontWeight: 650,
    marginBottom: 6,
    color: "#344054",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
    gap: 15,
  },
  card: {
    background: "#fff",
    border: "1px solid #e5e9f2",
    borderRadius: 11,
    padding: 17,
    display: "flex",
    flexDirection: "column",
    gap: 10,
  },
  category: {
    alignSelf: "flex-start",
    borderRadius: 20,
    padding: "5px 10px",
    background: "#eeedff",
    color: "#5145cd",
    fontSize: 11,
    fontWeight: 700,
  },
  description: {
    color: "#667085",
    fontSize: 13,
    lineHeight: 1.5,
    margin: 0,
  },
  actions: {
    display: "flex",
    flexWrap: "wrap",
    gap: 8,
    marginTop: "auto",
    paddingTop: 10,
  },
  empty: {
    border: "1px dashed #d8deea",
    borderRadius: 10,
    padding: 30,
    textAlign: "center",
    color: "#667085",
  },
  overlay: {
    position: "fixed",
    inset: 0,
    zIndex: 10,
    background: "rgba(15, 23, 42, 0.5)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  },
  modal: {
    width: "100%",
    maxWidth: 540,
    maxHeight: "90vh",
    overflowY: "auto",
    background: "#fff",
    borderRadius: 14,
    padding: 24,
    boxSizing: "border-box",
  },
  nodeList: {
    display: "flex",
    flexWrap: "wrap",
    gap: 9,
    padding: 15,
    borderRadius: 9,
    background: "#f7f8fc",
  },
  node: {
    border: "1px solid #c7c9f8",
    background: "#eeedff",
    color: "#3730a3",
    borderRadius: 8,
    padding: "9px 12px",
    fontSize: 13,
    fontWeight: 650,
  },
  connectionList: {
    paddingLeft: 20,
    color: "#475467",
    fontSize: 13,
    lineHeight: 1.8,
  },
  notice: {
    padding: "11px 14px",
    borderRadius: 8,
    background: "#ecfdf3",
    color: "#027a48",
    fontSize: 13,
    marginBottom: 18,
  },
};

function createId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function parseLines(value) {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function DiagramPreview({ template }) {
  return (
    <div>
      <h3 style={{ fontSize: 14 }}>Diagram nodes</h3>

      <div style={styles.nodeList}>
        {template.nodes.map((node, index) => (
          <React.Fragment key={`${node}-${index}`}>
            <span style={styles.node}>{node}</span>
            {index < template.nodes.length - 1 && (
              <span aria-hidden="true" style={{ color: "#98a2b3" }}>
                →
              </span>
            )}
          </React.Fragment>
        ))}
      </div>

      <h3 style={{ fontSize: 14, marginTop: 18 }}>Connections</h3>

      {template.connections.length > 0 ? (
        <ul style={styles.connectionList}>
          {template.connections.map((connection, index) => (
            <li key={`${connection}-${index}`}>{connection}</li>
          ))}
        </ul>
      ) : (
        <p style={styles.description}>No connections defined.</p>
      )}
    </div>
  );
}

function TemplateCard({ template, onPreview }) {
  return (
    <article aria-label={`${template.name} template`} style={styles.card}>
      <span style={styles.category}>{template.category}</span>

      <h3 style={{ margin: 0, fontSize: 16 }}>{template.name}</h3>

      <p style={styles.description}>{template.description}</p>

      <div style={styles.actions}>
        <button
          type="button"
          style={styles.secondaryButton}
          onClick={() => onPreview(template)}
        >
          Preview {template.name}
        </button>
      </div>
    </article>
  );
}

export function App() {
  const [templates, setTemplates] = useState(INITIAL_TEMPLATES);
  const [instances, setInstances] = useState([]);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All categories");

  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "",
    description: "",
    category: "Flowchart",
    nodes: "",
    connections: "",
  });

  const filteredTemplates = useMemo(() => {
    const query = search.trim().toLowerCase();

    return templates.filter((template) => {
      const matchesCategory =
        category === "All categories" || template.category === category;

      const matchesSearch =
        !query ||
        template.name.toLowerCase().includes(query) ||
        template.description.toLowerCase().includes(query);

      return matchesCategory && matchesSearch;
    });
  }, [templates, search, category]);

  function updateForm(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function openCreateForm() {
    setForm({
      name: "",
      description: "",
      category: "Flowchart",
      nodes: "",
      connections: "",
    });

    setError("");
    setShowCreateForm(true);
  }

  function createTemplate(event) {
    event.preventDefault();

    const name = form.name.trim();
    const nodes = parseLines(form.nodes);
    const connections = parseLines(form.connections);

    if (!name) {
      setError("Template name is required.");
      return;
    }

    if (nodes.length === 0) {
      setError("Add at least one diagram node.");
      return;
    }

    const newTemplate = {
      id: createId("template"),
      name,
      description: form.description.trim(),
      category: form.category,
      nodes,
      connections,
    };

    setTemplates((current) => [newTemplate, ...current]);
    setShowCreateForm(false);
    setSearch("");
    setCategory("All categories");
    setNotice(`"${name}" was added to the template library.`);
  }

  function instantiateTemplate(template) {
    const instance = {
      ...template,
      id: createId("diagram"),
      sourceTemplateId: template.id,
      instanceName: `${template.name} copy`,
      nodes: [...template.nodes],
      connections: [...template.connections],
    };

    setInstances((current) => [instance, ...current]);
    setSelectedTemplate(null);
    setNotice(`"${template.name}" was added to My Diagrams.`);
  }

  return (
    <main style={styles.page}>
      <div style={styles.container}>
        <header style={styles.header}>
          <div>
            <h1 style={styles.title}>Diagram Template Library</h1>
            <p style={styles.subtitle}>
              Discover, organize, and reuse diagram templates.
            </p>
          </div>

          <button type="button" style={styles.button} onClick={openCreateForm}>
            Create Template
          </button>
        </header>

        {notice && (
          <div role="status" style={styles.notice}>
            {notice}
          </div>
        )}

        <section aria-labelledby="library-heading" style={styles.panel}>
          <h2 id="library-heading" style={styles.sectionTitle}>
            Template Library
          </h2>

          <div style={styles.field}>
            <label style={styles.label} htmlFor="template-search">
              Search templates
            </label>
            <input
              id="template-search"
              type="search"
              aria-label="Search templates"
              placeholder="Search by name or description"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              style={styles.input}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label} htmlFor="category-filter">
              Filter by category
            </label>
            <select
              id="category-filter"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              style={styles.input}
            >
              <option value="All categories">All categories</option>
              {CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <p style={{ ...styles.description, marginBottom: 15 }}>
            {filteredTemplates.length} templates available
          </p>

          {filteredTemplates.length > 0 ? (
            <div style={styles.grid}>
              {filteredTemplates.map((template) => (
                <TemplateCard
                  key={template.id}
                  template={template}
                  onPreview={setSelectedTemplate}
                />
              ))}
            </div>
          ) : (
            <div style={styles.empty}>
              <strong>No templates found</strong>
              <p style={styles.description}>
                Try another search term or category.
              </p>
            </div>
          )}
        </section>

        <section aria-labelledby="diagrams-heading" style={styles.panel}>
          <h2 id="diagrams-heading" style={styles.sectionTitle}>
            My Diagrams
          </h2>

          {instances.length === 0 ? (
            <div style={styles.empty}>
              <strong>No diagrams created yet</strong>
              <p style={styles.description}>
                Preview a template and use it to create your first diagram.
              </p>
            </div>
          ) : (
            <div style={styles.grid}>
              {instances.map((instance) => (
                <article
                  key={instance.id}
                  aria-label={`${instance.instanceName} diagram`}
                  style={styles.card}
                >
                  <span style={styles.category}>{instance.category}</span>

                  <h3 style={{ margin: 0, fontSize: 16 }}>
                    {instance.instanceName}
                  </h3>

                  <p style={styles.description}>Based on {instance.name}</p>

                  <div style={styles.actions}>
                    <button
                      type="button"
                      style={styles.secondaryButton}
                      onClick={() => setSelectedTemplate(instance)}
                    >
                      Preview {instance.instanceName}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      {showCreateForm && (
        <div style={styles.overlay}>
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-heading"
            style={styles.modal}
          >
            <h2 id="create-heading" style={{ marginTop: 0 }}>
              Create a template
            </h2>

            <form onSubmit={createTemplate}>
              <div style={styles.field}>
                <label style={styles.label} htmlFor="template-name">
                  Template name
                </label>
                <input
                  id="template-name"
                  name="name"
                  value={form.name}
                  onChange={updateForm}
                  style={styles.input}
                  required
                />
              </div>

              <div style={styles.field}>
                <label style={styles.label} htmlFor="template-description">
                  Description
                </label>
                <textarea
                  id="template-description"
                  name="description"
                  value={form.description}
                  onChange={updateForm}
                  rows={2}
                  style={styles.input}
                />
              </div>

              <div style={styles.field}>
                <label style={styles.label} htmlFor="template-category">
                  Template category
                </label>
                <select
                  id="template-category"
                  name="category"
                  value={form.category}
                  onChange={updateForm}
                  style={styles.input}
                >
                  {CATEGORIES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div style={styles.field}>
                <label style={styles.label} htmlFor="template-nodes">
                  Diagram nodes (one per line)
                </label>
                <textarea
                  id="template-nodes"
                  name="nodes"
                  value={form.nodes}
                  onChange={updateForm}
                  rows={4}
                  style={styles.input}
                />
              </div>

              <div style={styles.field}>
                <label style={styles.label} htmlFor="template-connections">
                  Connections (one per line)
                </label>
                <textarea
                  id="template-connections"
                  name="connections"
                  value={form.connections}
                  onChange={updateForm}
                  rows={3}
                  style={styles.input}
                />
              </div>

              {error && (
                <p role="alert" style={{ color: "#b42318", fontSize: 13 }}>
                  {error}
                </p>
              )}

              <div
                style={{ display: "flex", justifyContent: "flex-end", gap: 9 }}
              >
                <button
                  type="button"
                  style={styles.secondaryButton}
                  onClick={() => setShowCreateForm(false)}
                >
                  Cancel
                </button>

                <button type="submit" style={styles.button}>
                  Save template
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {selectedTemplate && (
        <div style={styles.overlay}>
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="preview-heading"
            style={styles.modal}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: 12,
                alignItems: "flex-start",
              }}
            >
              <div>
                <span style={styles.category}>{selectedTemplate.category}</span>

                <h2 id="preview-heading">
                  {selectedTemplate.instanceName || selectedTemplate.name}
                </h2>

                <p style={styles.description}>{selectedTemplate.description}</p>
              </div>

              <button
                type="button"
                aria-label="Close preview"
                style={styles.secondaryButton}
                onClick={() => setSelectedTemplate(null)}
              >
                Close
              </button>
            </div>

            <DiagramPreview template={selectedTemplate} />

            {!selectedTemplate.instanceName && (
              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  marginTop: 20,
                }}
              >
                <button
                  type="button"
                  style={styles.button}
                  onClick={() => instantiateTemplate(selectedTemplate)}
                >
                  Use Template
                </button>
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
