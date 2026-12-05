import { useEffect, useMemo, useState } from "react";

const INITIAL_RESULTS = [
  {
    id: "doc-101",
    title: "Engineering Onboarding Guide",
    description:
      "A practical guide to engineering tools, workflows, and team conventions.",
    content: "Setup repository development environment onboarding",
    source: "Documents",
    category: "Documentation",
    status: "Published",
    tags: ["engineering", "onboarding", "setup"],
  },
  {
    id: "doc-102",
    title: "Search API Reference",
    description:
      "API endpoints, query parameters, pagination, and response formats.",
    content: "Search API reference endpoints filters",
    source: "Documents",
    category: "Documentation",
    status: "Published",
    tags: ["api", "search", "reference"],
  },
  {
    id: "doc-103",
    title: "Incident Response Playbook",
    description: "Operational steps for investigating and resolving incidents.",
    content: "incident response escalation troubleshooting",
    source: "Documents",
    category: "Documentation",
    status: "Draft",
    tags: ["operations", "incident", "support"],
  },
  {
    id: "person-201",
    title: "Avery Johnson",
    description:
      "Engineering lead focused on platform reliability and developer experience.",
    content: "Engineering platform reliability",
    source: "People",
    category: "People",
    status: "Active",
    tags: ["engineering", "platform", "lead"],
  },
  {
    id: "person-202",
    title: "Morgan Chen",
    description: "Product manager for search and discovery experiences.",
    content: "Product search discovery",
    source: "People",
    category: "People",
    status: "Active",
    tags: ["product", "search", "discovery"],
  },
  {
    id: "person-203",
    title: "Jordan Patel",
    description: "Support specialist handling customer escalations.",
    content: "Customer support escalation",
    source: "People",
    category: "People",
    status: "Inactive",
    tags: ["support", "customer"],
  },
  {
    id: "project-301",
    title: "Unified Search",
    description:
      "A project to bring distributed information into one search experience.",
    content: "Global federated search relevance",
    source: "Projects",
    category: "Projects",
    status: "In Progress",
    tags: ["search", "platform", "discovery"],
  },
  {
    id: "project-302",
    title: "Developer Portal Refresh",
    description: "Improve documentation discovery and developer onboarding.",
    content: "Portal documentation developer experience",
    source: "Projects",
    category: "Projects",
    status: "Planned",
    tags: ["developer", "documentation", "portal"],
  },
  {
    id: "project-303",
    title: "Reliability Initiative",
    description:
      "Reduce service interruptions and improve operational visibility.",
    content: "Reliability incidents monitoring",
    source: "Projects",
    category: "Projects",
    status: "In Progress",
    tags: ["reliability", "operations"],
  },
  {
    id: "ticket-401",
    title: "Search results are missing",
    description:
      "A user reports that recently published documents do not appear.",
    content: "Search indexing missing documents",
    source: "Support Tickets",
    category: "Support",
    status: "Open",
    tags: ["search", "indexing", "bug"],
  },
  {
    id: "ticket-402",
    title: "Unable to access project workspace",
    description: "Workspace access fails for a member of the engineering team.",
    content: "Access permissions workspace engineering",
    source: "Support Tickets",
    category: "Support",
    status: "In Progress",
    tags: ["access", "permissions"],
  },
  {
    id: "ticket-403",
    title: "Autocomplete suggestions are delayed",
    description: "Suggestions take too long to appear when typing a query.",
    content: "Autocomplete latency search suggestions",
    source: "Support Tickets",
    category: "Support",
    status: "Resolved",
    tags: ["search", "autocomplete", "performance"],
  },
];

const SOURCES = ["Documents", "People", "Projects", "Support Tickets"];
const CATEGORIES = ["Documentation", "People", "Projects", "Support"];
const STATUSES = [
  "Published",
  "Draft",
  "Active",
  "Inactive",
  "In Progress",
  "Planned",
  "Open",
  "Resolved",
];
const FIELDS = ["title", "category", "source", "status", "tag"];
const OPERATORS = ["contains", "equals"];

const makeRule = () => ({
  id: `rule-${Math.random().toString(36).slice(2, 9)}`,
  field: "title",
  operator: "contains",
  value: "",
});

const makeGroup = () => ({
  id: `group-${Math.random().toString(36).slice(2, 9)}`,
  type: "group",
  logic: "AND",
  children: [makeRule()],
});

const INITIAL_QUERY_GROUP = {
  id: "root",
  type: "group",
  logic: "AND",
  children: [],
};

function normalize(value) {
  return String(value ?? "")
    .trim()
    .toLowerCase();
}

function getFieldValue(result, field) {
  if (field === "tag") return result.tags.join(" ");
  return String(result[field] ?? "");
}

function matchesRule(result, rule) {
  if (!rule.value.trim()) return true;

  const actual = normalize(getFieldValue(result, rule.field));
  const expected = normalize(rule.value);

  return rule.operator === "equals"
    ? actual === expected
    : actual.includes(expected);
}

function matchesGroup(result, group) {
  if (!group.children.length) return true;

  const outcomes = group.children.map((child) =>
    child.type === "group"
      ? matchesGroup(result, child)
      : matchesRule(result, child),
  );

  return group.logic === "OR"
    ? outcomes.some(Boolean)
    : outcomes.every(Boolean);
}

function updateGroupNode(group, targetId, updater) {
  if (group.id === targetId) return updater(group);

  return {
    ...group,
    children: group.children.map((child) => {
      if (child.id === targetId) return updater(child);

      return child.type === "group"
        ? updateGroupNode(child, targetId, updater)
        : child;
    }),
  };
}

function removeNode(group, targetId) {
  return {
    ...group,
    children: group.children
      .filter((child) => child.id !== targetId)
      .map((child) =>
        child.type === "group" ? removeNode(child, targetId) : child,
      ),
  };
}

function collectSuggestions(query) {
  const value = normalize(query);
  if (!value) return [];

  const titles = INITIAL_RESULTS.filter((item) =>
    normalize(item.title).includes(value),
  ).map((item) => item.title);

  const tags = INITIAL_RESULTS.flatMap((item) => item.tags).filter((tag) =>
    normalize(tag).includes(value),
  );

  return [...new Set([...titles, ...tags])].slice(0, 6);
}

export function App() {
  const [query, setQuery] = useState("");
  const [executedQuery, setExecutedQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [suggestionIndex, setSuggestionIndex] = useState(-1);
  const [history, setHistory] = useState([]);
  const [selectedSources, setSelectedSources] = useState(SOURCES);
  const [category, setCategory] = useState("All");
  const [status, setStatus] = useState("All");
  const [queryGroup, setQueryGroup] = useState(INITIAL_QUERY_GROUP);
  const [presets, setPresets] = useState([]);
  const [presetName, setPresetName] = useState("");
  const [activeResult, setActiveResult] = useState(-1);
  const [detail, setDetail] = useState(null);
  const [failedSources, setFailedSources] = useState([]);
  const [failureSource, setFailureSource] = useState("Documents");
  const [notice, setNotice] = useState("");
  const [suggestionTimer, setSuggestionTimer] = useState(null);

  useEffect(() => {
    return () => {
      if (suggestionTimer) clearTimeout(suggestionTimer);
    };
  }, [suggestionTimer]);

  const availableResults = useMemo(
    () =>
      INITIAL_RESULTS.filter((item) => !failedSources.includes(item.source)),
    [failedSources],
  );

  const filteredResults = useMemo(() => {
    const term = normalize(executedQuery);

    return availableResults.filter((item) => {
      const searchable = normalize(
        [
          item.title,
          item.description,
          item.content,
          item.category,
          item.source,
          item.status,
          ...item.tags,
        ].join(" "),
      );

      const textMatch = !term || searchable.includes(term);
      const sourceMatch = selectedSources.includes(item.source);
      const categoryMatch = category === "All" || item.category === category;
      const statusMatch = status === "All" || item.status === status;
      const queryMatch = matchesGroup(item, queryGroup);

      return (
        textMatch && sourceMatch && categoryMatch && statusMatch && queryMatch
      );
    });
  }, [
    availableResults,
    executedQuery,
    selectedSources,
    category,
    status,
    queryGroup,
  ]);

  const groupedResults = useMemo(() => {
    return CATEGORIES.map((name) => ({
      name,
      items: filteredResults.filter((item) => item.category === name),
    })).filter((group) => group.items.length > 0);
  }, [filteredResults]);

  const flatResults = useMemo(
    () => groupedResults.flatMap((group) => group.items),
    [groupedResults],
  );

  useEffect(() => {
    setActiveResult((current) =>
      flatResults.length
        ? Math.min(Math.max(current, 0), flatResults.length - 1)
        : -1,
    );
  }, [flatResults.length]);

  function executeSearch(value = query) {
    if (suggestionTimer) {
      clearTimeout(suggestionTimer);
      setSuggestionTimer(null);
    }

    setSuggestions([]);
    setSuggestionsOpen(false);
    setSuggestionIndex(-1);

    const nextQuery = value.trim();
    setQuery(nextQuery);
    setExecutedQuery(nextQuery);
    setActiveResult(-1);
    setDetail(null);

    if (nextQuery) {
      setHistory((current) =>
        [nextQuery, ...current.filter((item) => item !== nextQuery)].slice(
          0,
          8,
        ),
      );
    }
  }

  function updateSearchInput(value) {
    setQuery(value);
    setSuggestionIndex(-1);

    if (suggestionTimer) clearTimeout(suggestionTimer);

    if (!value.trim()) {
      setSuggestions([]);
      setSuggestionsOpen(false);
      return;
    }

    const timer = setTimeout(() => {
      setSuggestions(collectSuggestions(value));
      setSuggestionsOpen(true);
    }, 250);

    setSuggestionTimer(timer);
  }

  function handleSearchKeyDown(event) {
    if (event.key === "Escape") {
      setSuggestionsOpen(false);
      setSuggestionIndex(-1);
      return;
    }

    if (event.key === "ArrowDown" && suggestionsOpen && suggestions.length) {
      event.preventDefault();
      setSuggestionIndex((current) => (current + 1) % suggestions.length);
      return;
    }

    if (event.key === "ArrowUp" && suggestionsOpen && suggestions.length) {
      event.preventDefault();
      setSuggestionIndex((current) =>
        current <= 0 ? suggestions.length - 1 : current - 1,
      );
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      if (suggestionsOpen && suggestionIndex >= 0) {
        executeSearch(suggestions[suggestionIndex]);
      } else {
        executeSearch();
      }
    }
  }

  function toggleSource(source) {
    setSelectedSources((current) =>
      current.includes(source)
        ? current.filter((item) => item !== source)
        : [...current, source],
    );
  }

  function clearFilters() {
    setSelectedSources(SOURCES);
    setCategory("All");
    setStatus("All");
    setQueryGroup(INITIAL_QUERY_GROUP);
  }

  function addRule(groupId = "root") {
    setQueryGroup((current) =>
      updateGroupNode(current, groupId, (group) => ({
        ...group,
        children: [...group.children, makeRule()],
      })),
    );
  }

  function addNestedGroup(groupId = "root") {
    setQueryGroup((current) =>
      updateGroupNode(current, groupId, (group) => ({
        ...group,
        children: [...group.children, makeGroup()],
      })),
    );
  }

  function updateRule(ruleId, key, value) {
    setQueryGroup((current) =>
      updateGroupNode(current, ruleId, (rule) => ({ ...rule, [key]: value })),
    );
  }

  function updateLogic(groupId, logic) {
    setQueryGroup((current) =>
      updateGroupNode(current, groupId, (group) => ({ ...group, logic })),
    );
  }

  function savePreset() {
    const name = presetName.trim();
    if (!name) {
      setNotice("Enter a name before saving the preset.");
      return;
    }

    const preset = {
      id: `preset-${Date.now()}`,
      name,
      query,
      selectedSources: [...selectedSources],
      category,
      status,
      queryGroup: JSON.parse(JSON.stringify(queryGroup)),
    };

    setPresets((current) => [
      ...current.filter((item) => item.name !== name),
      preset,
    ]);
    setPresetName("");
    setNotice(`Preset "${name}" saved.`);
  }

  function loadPreset(preset) {
    setQuery(preset.query);
    setExecutedQuery(preset.query);
    setSelectedSources(preset.selectedSources);
    setCategory(preset.category);
    setStatus(preset.status);
    setQueryGroup(JSON.parse(JSON.stringify(preset.queryGroup)));
    setSuggestionsOpen(false);
    setNotice(`Preset "${preset.name}" applied.`);
  }

  function deletePreset(presetId) {
    setPresets((current) => current.filter((item) => item.id !== presetId));
  }

  function simulateFailure() {
    setFailedSources((current) =>
      current.includes(failureSource) ? current : [...current, failureSource],
    );
    setNotice(`${failureSource} is currently unavailable.`);
  }

  function retrySource(source) {
    setFailedSources((current) => current.filter((item) => item !== source));
    setNotice(`${source} is available again.`);
  }

  function handleResultKeyDown(event) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveResult((current) =>
        Math.min(current + 1, flatResults.length - 1),
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveResult((current) => Math.max(current - 1, 0));
    } else if (event.key === "Enter" && activeResult >= 0) {
      setDetail(flatResults[activeResult]);
    }
  }

  function renderGroup(group, depth = 0) {
    return (
      <div
        key={group.id}
        style={{
          border: "1px solid #d8dee8",
          borderRadius: 8,
          padding: 10,
          marginTop: 8,
          marginLeft: depth * 12,
          background: depth ? "#f8fafc" : "#fff",
        }}
      >
        <div style={styles.row}>
          <strong>{depth ? "Nested group" : "Rules"}</strong>
          <label>
            Match
            <select
              data-testid="query-group-logic"
              aria-label="Query group logic"
              value={group.logic}
              onChange={(event) => updateLogic(group.id, event.target.value)}
            >
              <option value="AND">ALL (AND)</option>
              <option value="OR">ANY (OR)</option>
            </select>
          </label>
          {depth > 0 && (
            <button
              type="button"
              onClick={() =>
                setQueryGroup((current) => removeNode(current, group.id))
              }
              aria-label="Remove nested group"
            >
              Remove group
            </button>
          )}
        </div>

        {group.children.map((child) =>
          child.type === "group" ? (
            renderGroup(child, depth + 1)
          ) : (
            <div key={child.id} data-testid="query-rule" style={styles.rule}>
              <select
                data-testid="query-rule-field"
                aria-label="Rule field"
                value={child.field}
                onChange={(event) =>
                  updateRule(child.id, "field", event.target.value)
                }
              >
                {FIELDS.map((field) => (
                  <option key={field} value={field}>
                    {field}
                  </option>
                ))}
              </select>
              <select
                data-testid="query-rule-operator"
                aria-label="Rule operator"
                value={child.operator}
                onChange={(event) =>
                  updateRule(child.id, "operator", event.target.value)
                }
              >
                {OPERATORS.map((operator) => (
                  <option key={operator} value={operator}>
                    {operator}
                  </option>
                ))}
              </select>
              <input
                data-testid="query-rule-value"
                aria-label="Rule value"
                value={child.value}
                onChange={(event) =>
                  updateRule(child.id, "value", event.target.value)
                }
                placeholder="Value"
              />
              <button
                type="button"
                data-testid="remove-query-rule"
                aria-label="Remove rule"
                onClick={() =>
                  setQueryGroup((current) => removeNode(current, child.id))
                }
              >
                Remove
              </button>
            </div>
          ),
        )}

        <div style={styles.row}>
          <button type="button" onClick={() => addRule(group.id)}>
            Add rule
          </button>
          <button type="button" onClick={() => addNestedGroup(group.id)}>
            Add nested group
          </button>
        </div>
      </div>
    );
  }

  return (
    <main data-testid="search-explorer" style={styles.page}>
      <header style={styles.header}>
        <div>
          <p style={styles.eyebrow}>WORKSPACE DISCOVERY</p>
          <h1 style={{ margin: "4px 0" }}>Search Explorer</h1>
          <p style={styles.muted}>
            Search across documents, people, projects, and support.
          </p>
        </div>
        <span style={styles.pill}>Federated search</span>
      </header>

      <section style={styles.searchPanel} aria-label="Global search">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            executeSearch();
          }}
          style={styles.searchRow}
        >
          <input
            data-testid="search-input"
            aria-label="Search everything"
            value={query}
            onChange={(event) => updateSearchInput(event.target.value)}
            onFocus={() => {
              if (query.trim()) setSuggestionsOpen(true);
            }}
            onKeyDown={handleSearchKeyDown}
            placeholder="Search documents, people, projects, tickets..."
            autoComplete="off"
          />
          <button data-testid="search-button" type="submit">
            Search
          </button>
        </form>

        {suggestionsOpen && suggestions.length > 0 && (
          <ul
            data-testid="search-suggestions"
            role="listbox"
            style={styles.suggestions}
          >
            {suggestions.map((suggestion, index) => (
              <li key={suggestion}>
                <button
                  type="button"
                  role="option"
                  aria-selected={index === suggestionIndex}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => executeSearch(suggestion)}
                  style={{
                    ...styles.suggestion,
                    background: index === suggestionIndex ? "#e8eefc" : "#fff",
                  }}
                >
                  {suggestion}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div style={styles.columns}>
        <aside style={styles.sidebar}>
          <section style={styles.panel}>
            <div style={styles.row}>
              <h2 style={styles.sectionTitle}>Recent searches</h2>
              <button
                data-testid="clear-history"
                type="button"
                onClick={() => setHistory([])}
                disabled={!history.length}
              >
                Clear
              </button>
            </div>
            <ul data-testid="search-history" style={styles.plainList}>
              {history.map((item) => (
                <li key={item}>
                  <button
                    type="button"
                    style={styles.textButton}
                    onClick={() => executeSearch(item)}
                  >
                    {item}
                  </button>
                </li>
              ))}
              {!history.length && (
                <li style={styles.muted}>No recent searches.</li>
              )}
            </ul>
          </section>

          <section data-testid="source-filters" style={styles.panel}>
            <h2 style={styles.sectionTitle}>Sources</h2>
            {SOURCES.map((source) => (
              <label key={source} style={styles.checkRow}>
                <input
                  data-testid="source-filter"
                  type="checkbox"
                  checked={selectedSources.includes(source)}
                  onChange={() => toggleSource(source)}
                />
                {source}
                {failedSources.includes(source) && (
                  <span style={styles.errorText}>Unavailable</span>
                )}
              </label>
            ))}
          </section>

          <section data-testid="faceted-filters" style={styles.panel}>
            <h2 style={styles.sectionTitle}>Filters</h2>
            <label style={styles.field}>
              Category
              <select
                data-testid="category-filter"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
              >
                <option>All</option>
                {CATEGORIES.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <label style={styles.field}>
              Status
              <select
                data-testid="status-filter"
                value={status}
                onChange={(event) => setStatus(event.target.value)}
              >
                <option>All</option>
                {STATUSES.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <button
              data-testid="clear-filters"
              type="button"
              onClick={clearFilters}
            >
              Clear filters
            </button>
          </section>

          <section data-testid="saved-presets" style={styles.panel}>
            <h2 style={styles.sectionTitle}>Saved presets</h2>
            <label style={styles.field}>
              Preset name
              <input
                data-testid="preset-name"
                value={presetName}
                onChange={(event) => setPresetName(event.target.value)}
                placeholder="e.g. Open search tickets"
              />
            </label>
            <button
              data-testid="save-preset"
              type="button"
              onClick={savePreset}
            >
              Save current search
            </button>
            <ul style={styles.plainList}>
              {presets.map((preset) => (
                <li
                  key={preset.id}
                  data-testid="preset-item"
                  style={styles.presetRow}
                >
                  <button
                    type="button"
                    style={styles.textButton}
                    onClick={() => loadPreset(preset)}
                  >
                    {preset.name}
                  </button>
                  <button
                    data-testid="delete-preset"
                    type="button"
                    aria-label={`Delete ${preset.name}`}
                    onClick={() => deletePreset(preset.id)}
                  >
                    ×
                  </button>
                </li>
              ))}
              {!presets.length && (
                <li style={styles.muted}>No saved presets.</li>
              )}
            </ul>
          </section>
        </aside>

        <section style={styles.content}>
          <section data-testid="query-builder" style={styles.panel}>
            <div style={styles.row}>
              <div>
                <h2 style={styles.sectionTitle}>Advanced query</h2>
                <p style={styles.muted}>
                  Combine field rules with nested AND / OR groups.
                </p>
              </div>
            </div>
            {renderGroup(queryGroup)}
            <div style={{ ...styles.row, marginTop: 8 }}>
              <button
                data-testid="add-query-rule"
                type="button"
                onClick={() => addRule()}
              >
                Add query rule
              </button>
              <button
                data-testid="add-query-group"
                type="button"
                onClick={() => addNestedGroup()}
              >
                Add query group
              </button>
            </div>
          </section>

          <section style={styles.panel}>
            <div style={styles.row}>
              <div>
                <h2 style={styles.sectionTitle}>Source health</h2>
                <p style={styles.muted}>
                  Simulate an unavailable federated source.
                </p>
              </div>
            </div>
            <div style={styles.row}>
              <select
                aria-label="Source to simulate failure"
                value={failureSource}
                onChange={(event) => setFailureSource(event.target.value)}
              >
                {SOURCES.map((source) => (
                  <option key={source}>{source}</option>
                ))}
              </select>
              <button
                data-testid="source-failure-toggle"
                type="button"
                onClick={simulateFailure}
                disabled={failedSources.includes(failureSource)}
              >
                Simulate source failure
              </button>
            </div>
            {failedSources.length > 0 && (
              <div
                data-testid="source-failures"
                role="alert"
                style={styles.failureBox}
              >
                {failedSources.map((source) => (
                  <div key={source} style={styles.row}>
                    <span>
                      <strong>{source}</strong> is unavailable. Other sources
                      remain searchable.
                    </span>
                    <button
                      data-testid="retry-source"
                      type="button"
                      onClick={() => retrySource(source)}
                    >
                      Retry
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section data-testid="search-results" style={styles.panel}>
            <div style={styles.row}>
              <div>
                <h2 style={styles.sectionTitle}>Results</h2>
                <p style={styles.muted}>
                  {filteredResults.length} result
                  {filteredResults.length === 1 ? "" : "s"}
                  {executedQuery
                    ? ` for "${executedQuery}"`
                    : " across selected sources"}
                </p>
              </div>
              <span style={styles.pill}>
                {failedSources.length} source failures
              </span>
            </div>

            {groupedResults.length === 0 ? (
              <div data-testid="empty-results" style={styles.empty}>
                <strong>No results found</strong>
                <p>Try another search term or clear one or more filters.</p>
              </div>
            ) : (
              <div
                role="list"
                aria-label="Search results"
                tabIndex={0}
                onKeyDown={handleResultKeyDown}
                style={styles.resultList}
              >
                {groupedResults.map((group) => (
                  <section key={group.name} data-testid="result-group">
                    <h3 style={styles.groupHeading}>
                      {group.name} <span>({group.items.length})</span>
                    </h3>
                    {group.items.map((item) => {
                      const index = flatResults.findIndex(
                        (result) => result.id === item.id,
                      );
                      const selected = activeResult === index;

                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="listitem"
                          data-testid="search-result"
                          aria-current={selected ? "true" : undefined}
                          onFocus={() => setActiveResult(index)}
                          onMouseEnter={() => setActiveResult(index)}
                          onClick={() => {
                            setActiveResult(index);
                            setDetail(item);
                          }}
                          style={{
                            ...styles.result,
                            borderColor: selected ? "#4169d8" : "#e1e6ef",
                            background: selected ? "#f0f4ff" : "#fff",
                          }}
                        >
                          <span style={styles.resultTop}>
                            <strong>{item.title}</strong>
                            <span style={styles.status}>{item.status}</span>
                          </span>
                          <span style={styles.resultDescription}>
                            {item.description}
                          </span>
                          <span style={styles.metadata}>
                            {item.source} · {item.category}
                          </span>
                        </button>
                      );
                    })}
                  </section>
                ))}
              </div>
            )}
          </section>
        </section>
      </div>

      {detail && (
        <div
          data-testid="result-detail"
          role="dialog"
          aria-modal="true"
          aria-labelledby="detail-title"
          style={styles.dialogBackdrop}
        >
          <section style={styles.dialog}>
            <div style={styles.row}>
              <h2 id="detail-title">{detail.title}</h2>
              <button
                data-testid="close-result-detail"
                type="button"
                onClick={() => setDetail(null)}
                aria-label="Close result details"
              >
                ×
              </button>
            </div>
            <p>{detail.description}</p>
            <p>
              <strong>Source:</strong> {detail.source}
            </p>
            <p>
              <strong>Category:</strong> {detail.category}
            </p>
            <p>
              <strong>Status:</strong> {detail.status}
            </p>
            <p>
              <strong>Tags:</strong> {detail.tags.join(", ")}
            </p>
          </section>
        </div>
      )}

      {notice && (
        <div role="status" style={styles.notice}>
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice("")}
            aria-label="Dismiss message"
          >
            ×
          </button>
        </div>
      )}
    </main>
  );
}

const styles = {
  page: {
    maxWidth: 1440,
    margin: "0 auto",
    padding: "28px 22px 48px",
    color: "#172033",
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif",
    background: "#f4f6fa",
    minHeight: "100vh",
    boxSizing: "border-box",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 16,
    marginBottom: 22,
  },
  eyebrow: {
    fontSize: 11,
    letterSpacing: 1.5,
    fontWeight: 700,
    color: "#64748b",
  },
  muted: { color: "#68758a", fontSize: 13, margin: "5px 0" },
  pill: {
    borderRadius: 20,
    padding: "6px 11px",
    background: "#e8eefc",
    color: "#3456a5",
    fontSize: 12,
    whiteSpace: "nowrap",
  },
  searchPanel: { position: "relative", marginBottom: 20 },
  searchRow: { display: "flex", gap: 8 },
  columns: {
    display: "grid",
    gridTemplateColumns: "minmax(230px, 280px) minmax(0, 1fr)",
    gap: 18,
    alignItems: "start",
  },
  sidebar: { display: "grid", gap: 14 },
  content: { display: "grid", gap: 14, minWidth: 0 },
  panel: {
    background: "#fff",
    border: "1px solid #e1e6ef",
    borderRadius: 12,
    padding: 16,
    marginBottom: 14,
    boxShadow: "0 2px 8px rgba(20,35,65,.035)",
  },
  sectionTitle: { fontSize: 15, margin: "0 0 10px", fontWeight: 700 },
  row: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    flexWrap: "wrap",
  },
  field: {
    display: "grid",
    gap: 6,
    fontSize: 12,
    marginBottom: 12,
    color: "#526078",
  },
  checkRow: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    fontSize: 13,
    margin: "10px 0",
  },
  plainList: {
    listStyle: "none",
    padding: 0,
    margin: 0,
    display: "grid",
    gap: 7,
  },
  textButton: {
    border: 0,
    padding: 0,
    background: "transparent",
    color: "#3159ad",
    cursor: "pointer",
    textAlign: "left",
  },
  presetRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  suggestions: {
    position: "absolute",
    zIndex: 5,
    top: "100%",
    left: 0,
    right: 0,
    listStyle: "none",
    padding: 6,
    margin: 4,
    border: "1px solid #dce2ed",
    borderRadius: 9,
    background: "#fff",
    boxShadow: "0 8px 24px rgba(20,35,65,.12)",
  },
  suggestion: {
    display: "block",
    width: "100%",
    padding: "9px 10px",
    border: 0,
    borderRadius: 6,
    textAlign: "left",
    cursor: "pointer",
  },
  rule: {
    display: "grid",
    gridTemplateColumns:
      "minmax(90px, .8fr) minmax(100px, .9fr) minmax(120px, 1.5fr) auto",
    gap: 7,
    margin: "10px 0",
  },
  resultList: { display: "grid", gap: 14, outlineOffset: 3 },
  groupHeading: { fontSize: 13, color: "#53627a", margin: "12px 0 8px" },
  result: {
    display: "grid",
    width: "100%",
    gap: 6,
    padding: 12,
    marginBottom: 7,
    border: "1px solid",
    borderRadius: 8,
    textAlign: "left",
    cursor: "pointer",
  },
  resultTop: {
    display: "flex",
    justifyContent: "space-between",
    gap: 10,
    flexWrap: "wrap",
  },
  resultDescription: { color: "#58667c", fontSize: 13 },
  metadata: { color: "#7b8799", fontSize: 11 },
  status: { color: "#526078", fontSize: 11 },
  empty: { padding: 30, textAlign: "center", color: "#68758a" },
  errorText: { marginLeft: "auto", color: "#b42318", fontSize: 11 },
  failureBox: {
    marginTop: 12,
    padding: 10,
    borderRadius: 8,
    background: "#fff5f3",
    color: "#9d3025",
    display: "grid",
    gap: 8,
    fontSize: 12,
  },
  dialogBackdrop: {
    position: "fixed",
    inset: 0,
    zIndex: 10,
    background: "rgba(15,23,42,.42)",
    display: "grid",
    placeItems: "center",
    padding: 18,
  },
  dialog: {
    width: "min(520px, 100%)",
    background: "#fff",
    borderRadius: 12,
    padding: 22,
    boxShadow: "0 20px 60px rgba(0,0,0,.2)",
  },
  notice: {
    position: "fixed",
    right: 20,
    bottom: 20,
    display: "flex",
    gap: 14,
    alignItems: "center",
    background: "#172033",
    color: "#fff",
    borderRadius: 9,
    padding: "10px 14px",
    fontSize: 13,
    boxShadow: "0 8px 30px rgba(0,0,0,.2)",
  },
};
