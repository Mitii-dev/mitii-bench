import React, { useEffect, useMemo, useRef, useState } from "react";

const ROW_HEIGHT = 36;
const VIEWPORT_HEIGHT = 360;
const OVERSCAN = 3;

export function createTreeData() {
  return Array.from({ length: 5 }, (_, groupIndex) => {
    const groupNumber = groupIndex + 1;

    return {
      id: `group-${groupNumber}`,
      label: `Workspace ${groupNumber}`,
      children: Array.from({ length: 8 }, (_, folderIndex) => {
        const folderNumber = folderIndex + 1;

        return {
          id: `folder-${groupNumber}-${folderNumber}`,
          label: `Folder ${groupNumber}.${folderNumber}`,
          children: Array.from({ length: 12 }, (_, itemIndex) => ({
            id: `item-${groupNumber}-${folderNumber}-${itemIndex + 1}`,
            label: `Document ${groupNumber}.${folderNumber}.${itemIndex + 1}`,
            children: [],
          })),
        };
      }),
    };
  });
}

export function flattenVisibleTree(nodes, expandedIds) {
  const result = [];

  function visit(items, level, parentId = null) {
    items.forEach((node) => {
      const hasChildren = node.children.length > 0;

      result.push({
        id: node.id,
        label: node.label,
        level,
        parentId,
        hasChildren,
        expanded: hasChildren && expandedIds.has(node.id),
      });

      if (hasChildren && expandedIds.has(node.id)) {
        visit(node.children, level + 1, node.id);
      }
    });
  }

  visit(nodes, 1);
  return result;
}

function collectExpandableIds(nodes) {
  const ids = [];

  function visit(items) {
    items.forEach((node) => {
      if (node.children.length > 0) {
        ids.push(node.id);
        visit(node.children);
      }
    });
  }

  visit(nodes);
  return ids;
}

function buildNodeMap(nodes) {
  const map = new Map();

  function visit(items, parentId = null) {
    items.forEach((node) => {
      map.set(node.id, { ...node, parentId });
      visit(node.children, node.id);
    });
  }

  visit(nodes);
  return map;
}

export function App() {
  const treeData = useMemo(() => createTreeData(), []);
  const nodeMap = useMemo(() => buildNodeMap(treeData), [treeData]);
  const expandableIds = useMemo(
    () => collectExpandableIds(treeData),
    [treeData],
  );

  const [expandedIds, setExpandedIds] = useState(
    () => new Set(treeData.map((node) => node.id)),
  );
  const [activeId, setActiveId] = useState(treeData[0].id);
  const [selectedId, setSelectedId] = useState(null);
  const [scrollTop, setScrollTop] = useState(0);

  const viewportRef = useRef(null);
  const rowRefs = useRef(new Map());

  const visibleNodes = useMemo(
    () => flattenVisibleTree(treeData, expandedIds),
    [treeData, expandedIds],
  );

  const visibleIndexById = useMemo(
    () => new Map(visibleNodes.map((node, index) => [node.id, index])),
    [visibleNodes],
  );

  const startIndex = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN);

  const visibleCount = Math.ceil(VIEWPORT_HEIGHT / ROW_HEIGHT);
  const endIndex = Math.min(
    visibleNodes.length,
    startIndex + visibleCount + OVERSCAN * 2,
  );

  const renderedNodes = visibleNodes.slice(startIndex, endIndex);

  useEffect(() => {
    const index = visibleIndexById.get(activeId);

    if (index === undefined) return;

    const rowTop = index * ROW_HEIGHT;
    const rowBottom = rowTop + ROW_HEIGHT;
    const currentTop = viewportRef.current?.scrollTop ?? 0;
    const currentBottom = currentTop + VIEWPORT_HEIGHT;

    let nextTop = currentTop;

    if (rowTop < currentTop) {
      nextTop = rowTop;
    } else if (rowBottom > currentBottom) {
      nextTop = rowBottom - VIEWPORT_HEIGHT;
    }

    if (nextTop !== currentTop && viewportRef.current) {
      viewportRef.current.scrollTop = nextTop;
      setScrollTop(nextTop);
    }

    rowRefs.current.get(activeId)?.focus();
  }, [activeId, visibleIndexById, startIndex]);

  function setExpanded(id, expanded) {
    setExpandedIds((current) => {
      const next = new Set(current);

      if (expanded) {
        next.add(id);
      } else {
        next.delete(id);
      }

      return next;
    });
  }

  function toggleNode(node) {
    if (!node.hasChildren) return;

    const willExpand = !expandedIds.has(node.id);
    setExpanded(node.id, willExpand);

    if (!willExpand) {
      const activeNode = nodeMap.get(activeId);

      if (activeNode && isDescendantOf(activeNode, node.id, nodeMap)) {
        setActiveId(node.id);
      }
    }
  }

  function isDescendantOf(node, ancestorId, map) {
    let parentId = node.parentId;

    while (parentId) {
      if (parentId === ancestorId) return true;
      parentId = map.get(parentId)?.parentId ?? null;
    }

    return false;
  }

  function getVisibleNode(index) {
    return visibleNodes[Math.max(0, Math.min(index, visibleNodes.length - 1))];
  }

  function focusIndex(index) {
    const target = getVisibleNode(index);

    if (!target) return;

    const targetIndex = visibleIndexById.get(target.id);
    const targetTop = targetIndex * ROW_HEIGHT;
    const targetBottom = targetTop + ROW_HEIGHT;
    const currentTop = viewportRef.current?.scrollTop ?? 0;
    const currentBottom = currentTop + VIEWPORT_HEIGHT;

    let nextTop = currentTop;

    if (targetTop < currentTop) {
      nextTop = targetTop;
    } else if (targetBottom > currentBottom) {
      nextTop = targetBottom - VIEWPORT_HEIGHT;
    }

    if (viewportRef.current && nextTop !== currentTop) {
      viewportRef.current.scrollTop = nextTop;
      setScrollTop(nextTop);
    }

    setActiveId(target.id);
  }

  function handleKeyDown(event, node) {
    const index = visibleIndexById.get(node.id);

    if (index === undefined) return;

    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        focusIndex(index + 1);
        break;

      case "ArrowUp":
        event.preventDefault();
        focusIndex(index - 1);
        break;

      case "ArrowRight":
        event.preventDefault();

        if (node.hasChildren && !expandedIds.has(node.id)) {
          setExpanded(node.id, true);
        } else if (node.hasChildren && expandedIds.has(node.id)) {
          const firstChild = visibleNodes[index + 1];

          if (firstChild?.parentId === node.id) {
            setActiveId(firstChild.id);
          }
        }
        break;

      case "ArrowLeft":
        event.preventDefault();

        if (node.hasChildren && expandedIds.has(node.id)) {
          setExpanded(node.id, false);
        } else if (node.parentId) {
          setActiveId(node.parentId);
        }
        break;

      case "Home":
        event.preventDefault();
        focusIndex(0);
        break;

      case "End":
        event.preventDefault();
        focusIndex(visibleNodes.length - 1);
        break;

      case "Enter":
      case " ":
        event.preventDefault();
        setSelectedId(node.id);
        break;

      default:
        break;
    }
  }

  function expandAll() {
    setExpandedIds(new Set(expandableIds));
  }

  function collapseAll() {
    setExpandedIds(new Set());
    setActiveId(treeData[0].id);
  }

  function handleScroll(event) {
    setScrollTop(event.currentTarget.scrollTop);
  }

  const selectedNode = selectedId ? nodeMap.get(selectedId) : null;

  return (
    <main style={styles.page} data-testid="virtual-tree">
      <header style={styles.header}>
        <div>
          <p style={styles.eyebrow}>ACCESSIBILITY & PERFORMANCE</p>
          <h1 style={styles.title}>Workspace Explorer</h1>
          <p style={styles.subtitle}>
            Navigate a large workspace tree with keyboard controls.
          </p>
        </div>

        <div style={styles.actions}>
          <button
            type="button"
            data-testid="expand-all"
            onClick={expandAll}
            style={styles.secondaryButton}
          >
            Expand all
          </button>
          <button
            type="button"
            data-testid="collapse-all"
            onClick={collapseAll}
            style={styles.secondaryButton}
          >
            Collapse all
          </button>
        </div>
      </header>

      <section style={styles.summary} data-testid="tree-summary">
        <span>
          <strong>{visibleNodes.length}</strong> visible nodes
        </span>
        <span>
          <strong>{renderedNodes.length}</strong> rendered rows
        </span>
        <span>
          <strong>{expandedIds.size}</strong> expanded folders
        </span>
      </section>

      <section style={styles.panel}>
        <h2 style={styles.sectionTitle}>Workspace tree</h2>

        <div
          ref={viewportRef}
          data-testid="tree-viewport"
          style={styles.viewport}
          onScroll={handleScroll}
        >
          <div
            role="tree"
            aria-label="Workspace files and folders"
            style={{
              position: "relative",
              height: visibleNodes.length * ROW_HEIGHT,
              minWidth: "100%",
            }}
          >
            {renderedNodes.map((node, offset) => {
              const index = startIndex + offset;
              const isActive = node.id === activeId;
              const isSelected = node.id === selectedId;

              return (
                <div
                  key={node.id}
                  ref={(element) => {
                    if (element) rowRefs.current.set(node.id, element);
                    else rowRefs.current.delete(node.id);
                  }}
                  role="treeitem"
                  aria-level={node.level}
                  aria-expanded={node.hasChildren ? node.expanded : undefined}
                  aria-selected={isSelected}
                  tabIndex={isActive ? 0 : -1}
                  data-testid={`tree-row-${node.id}`}
                  onClick={() => {
                    setActiveId(node.id);
                    setSelectedId(node.id);
                  }}
                  onKeyDown={(event) => handleKeyDown(event, node)}
                  style={{
                    ...styles.row,
                    position: "absolute",
                    top: index * ROW_HEIGHT,
                    left: 0,
                    right: 0,
                    height: ROW_HEIGHT,
                    paddingLeft: 12 + (node.level - 1) * 22,
                    background: isSelected
                      ? "#dbeafe"
                      : isActive
                        ? "#f1f5f9"
                        : "transparent",
                    outline: isActive ? "2px solid #93c5fd" : "none",
                    outlineOffset: "-2px",
                  }}
                >
                  {node.hasChildren ? (
                    <button
                      type="button"
                      tabIndex={-1}
                      aria-label={`${node.expanded ? "Collapse" : "Expand"} ${node.label}`}
                      data-testid={`tree-toggle-${node.id}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        toggleNode(node);
                      }}
                      style={styles.toggle}
                    >
                      {node.expanded ? "▾" : "▸"}
                    </button>
                  ) : (
                    <span style={styles.leafMarker}>•</span>
                  )}

                  <span>{node.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        <p style={styles.hint}>
          Keyboard: ↑ ↓ navigate · ← collapse or parent · → expand or child ·
          Home / End jump · Enter / Space select
        </p>
      </section>

      <section style={styles.selection} aria-live="polite">
        <h2 style={styles.sectionTitle}>Selection</h2>
        {selectedNode ? (
          <div data-testid="selected-node">
            <strong>{selectedNode.label}</strong>
            <span style={styles.selectedId}>{selectedNode.id}</span>
          </div>
        ) : (
          <p data-testid="selected-node" style={styles.muted}>
            No node selected
          </p>
        )}
      </section>
    </main>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    padding: 32,
    background: "#f4f6fa",
    color: "#172033",
    fontFamily: "Inter, system-ui, sans-serif",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 20,
    flexWrap: "wrap",
    marginBottom: 24,
  },
  eyebrow: {
    margin: "0 0 8px",
    color: "#64748b",
    fontSize: 11,
    fontWeight: 800,
    letterSpacing: 1.5,
  },
  title: {
    margin: 0,
    fontSize: 30,
    letterSpacing: -0.8,
  },
  subtitle: {
    margin: "8px 0 0",
    color: "#64748b",
  },
  actions: {
    display: "flex",
    gap: 8,
    flexWrap: "wrap",
  },
  secondaryButton: {
    padding: "10px 14px",
    border: "1px solid #cbd5e1",
    borderRadius: 8,
    background: "#fff",
    color: "#243b63",
    fontWeight: 700,
    cursor: "pointer",
  },
  summary: {
    display: "flex",
    flexWrap: "wrap",
    gap: 20,
    padding: "14px 18px",
    marginBottom: 18,
    border: "1px solid #e2e8f0",
    borderRadius: 10,
    background: "#fff",
    color: "#64748b",
    fontSize: 13,
  },
  panel: {
    padding: 20,
    border: "1px solid #e2e8f0",
    borderRadius: 12,
    background: "#fff",
  },
  sectionTitle: {
    margin: "0 0 14px",
    fontSize: 17,
  },
  viewport: {
    height: VIEWPORT_HEIGHT,
    overflowY: "auto",
    overflowX: "hidden",
    border: "1px solid #e2e8f0",
    borderRadius: 8,
    background: "#fff",
  },
  row: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    boxSizing: "border-box",
    paddingRight: 12,
    borderBottom: "1px solid #f1f5f9",
    cursor: "default",
    fontSize: 13,
    whiteSpace: "nowrap",
  },
  toggle: {
    display: "inline-flex",
    width: 20,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
    padding: 0,
    border: 0,
    background: "transparent",
    color: "#475569",
    cursor: "pointer",
    fontSize: 16,
  },
  leafMarker: {
    display: "inline-flex",
    width: 20,
    justifyContent: "center",
    color: "#94a3b8",
  },
  hint: {
    margin: "12px 0 0",
    color: "#64748b",
    fontSize: 12,
    lineHeight: 1.6,
  },
  selection: {
    marginTop: 18,
    padding: 20,
    border: "1px solid #e2e8f0",
    borderRadius: 12,
    background: "#fff",
  },
  selectedId: {
    display: "block",
    marginTop: 5,
    color: "#64748b",
    fontSize: 12,
  },
  muted: {
    color: "#64748b",
    fontSize: 13,
  },
};
