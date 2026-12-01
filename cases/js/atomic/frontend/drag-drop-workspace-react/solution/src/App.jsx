import { useEffect, useRef, useState } from "react";

const STORAGE_KEY = "drag-drop-workspace-state";

const initialLists = {
  todo: [
    { id: "task-1", title: "Design dashboard" },
    { id: "task-2", title: "Review requirements" },
    { id: "task-3", title: "Create wireframes" },
  ],
  progress: [
    { id: "task-4", title: "Build navigation" },
    { id: "task-5", title: "Implement authentication" },
  ],
  done: [{ id: "task-6", title: "Initialize project" }],
};

const initialTree = [
  {
    id: "root-1",
    name: "Project",
    type: "folder",
    children: [
      {
        id: "folder-1",
        name: "Frontend",
        type: "folder",
        children: [
          {
            id: "file-1",
            name: "App.jsx",
            type: "file",
            children: [],
          },
        ],
      },
      {
        id: "folder-2",
        name: "Backend",
        type: "folder",
        children: [],
      },
    ],
  },
];

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function loadWorkspace() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (!saved) {
      return {
        lists: clone(initialLists),
        tree: clone(initialTree),
      };
    }

    const parsed = JSON.parse(saved);

    if (
      !parsed ||
      !parsed.lists ||
      !Array.isArray(parsed.tree) ||
      !["todo", "progress", "done"].every((key) =>
        Array.isArray(parsed.lists[key]),
      )
    ) {
      throw new Error("Invalid workspace data");
    }

    const ids = Object.values(parsed.lists)
      .flat()
      .map((item) => item.id);

    if (
      ids.some((id) => typeof id !== "string") ||
      new Set(ids).size !== ids.length
    ) {
      throw new Error("Invalid task identifiers");
    }

    return parsed;
  } catch {
    return {
      lists: clone(initialLists),
      tree: clone(initialTree),
    };
  }
}

function findNode(nodes, id) {
  for (const node of nodes) {
    if (node.id === id) return node;

    const found = findNode(node.children || [], id);

    if (found) return found;
  }

  return null;
}

function removeNode(nodes, id) {
  return nodes
    .filter((node) => node.id !== id)
    .map((node) => ({
      ...node,
      children: removeNode(node.children || [], id),
    }));
}

function updateChildren(nodes, parentId, callback) {
  return nodes.map((node) => {
    if (node.id === parentId) {
      return {
        ...node,
        children: callback(node.children || []),
      };
    }

    return {
      ...node,
      children: updateChildren(node.children || [], parentId, callback),
    };
  });
}

function containsNode(node, id) {
  if (node.id === id) return true;

  return (node.children || []).some((child) => containsNode(child, id));
}

function collectIds(nodes, result = new Set()) {
  for (const node of nodes) {
    if (!node || typeof node.id !== "string" || result.has(node.id)) {
      throw new Error("Invalid tree node");
    }

    result.add(node.id);

    if (!Array.isArray(node.children)) {
      throw new Error("Invalid tree children");
    }

    collectIds(node.children, result);
  }

  return result;
}

const listLabels = {
  todo: "To Do",
  progress: "In Progress",
  done: "Done",
};

const colors = {
  todo: "#64748b",
  progress: "#2563eb",
  done: "#16a34a",
};

export function App() {
  const [workspace, setWorkspace] = useState(loadWorkspace);
  const [message, setMessage] = useState("Workspace ready");
  const [dragged, setDragged] = useState(null);
  const [selected, setSelected] = useState(null);
  const [expanded, setExpanded] = useState(new Set(["root-1", "folder-1"]));

  const scrollRefs = useRef({});
  const skipNextPersist = useRef(false);

  useEffect(() => {
    if (skipNextPersist.current) {
      skipNextPersist.current = false;
      return;
    }

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace));
    } catch {
      setMessage("Unable to save workspace changes");
    }
  }, [workspace]);

  function announce(text) {
    setMessage(text);
  }

  function resetWorkspace() {
    skipNextPersist.current = true;

    setWorkspace({
      lists: clone(initialLists),
      tree: clone(initialTree),
    });

    setDragged(null);
    setSelected(null);
    setExpanded(new Set(["root-1", "folder-1"]));

    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // The in-memory reset still succeeds.
    }

    announce("Workspace reset successfully");
  }

  function moveTask(taskId, source, destination, targetId = null) {
    if (!workspace.lists[source] || !workspace.lists[destination]) {
      announce("Invalid destination list");
      return false;
    }

    const sourceItems = workspace.lists[source];
    const task = sourceItems.find((item) => item.id === taskId);

    if (!task) {
      announce("Task could not be found");
      return false;
    }

    const destinationItems = workspace.lists[destination];

    if (
      source !== destination &&
      destinationItems.some((item) => item.id === taskId)
    ) {
      announce("Duplicate tasks are not allowed");
      return false;
    }

    if (source === destination && targetId === taskId) {
      return false;
    }

    const nextLists = {
      ...workspace.lists,
      [source]: sourceItems.filter((item) => item.id !== taskId),
    };

    const targetItems =
      source === destination ? nextLists[destination] : [...destinationItems];

    const targetIndex = targetId
      ? targetItems.findIndex((item) => item.id === targetId)
      : -1;

    if (targetId && targetIndex === -1) {
      announce("Invalid drop target");
      return false;
    }

    targetItems.splice(
      targetIndex === -1 ? targetItems.length : targetIndex,
      0,
      task,
    );

    nextLists[destination] = targetItems;

    setWorkspace((previous) => ({
      ...previous,
      lists: nextLists,
    }));

    announce(`${task.title} moved to ${listLabels[destination]}`);

    return true;
  }

  function moveTreeNode(nodeId, parentId, beforeId = null) {
    const node = findNode(workspace.tree, nodeId);

    if (!node) {
      announce("Tree node not found");
      return false;
    }

    if (nodeId === parentId || containsNode(node, parentId)) {
      announce("Cannot move a node into itself or its descendants");
      return false;
    }

    if (parentId) {
      const parent = findNode(workspace.tree, parentId);

      if (!parent || parent.type !== "folder") {
        announce("Destination must be a folder");
        return false;
      }
    }

    const nextTree = removeNode(workspace.tree, nodeId);
    const updatedNode = clone(node);

    if (!parentId) {
      if (beforeId) {
        const index = nextTree.findIndex((item) => item.id === beforeId);

        if (index === -1) {
          announce("Invalid tree destination");
          return false;
        }

        nextTree.splice(index, 0, updatedNode);
      } else {
        nextTree.push(updatedNode);
      }
    } else {
      const parent = findNode(nextTree, parentId);

      if (!parent) {
        announce("Invalid tree destination");
        return false;
      }

      const siblings = parent.children || [];

      if (siblings.some((item) => item.id === updatedNode.id)) {
        announce("Duplicate tree node");
        return false;
      }

      const index = beforeId
        ? siblings.findIndex((item) => item.id === beforeId)
        : -1;

      if (beforeId && index === -1) {
        announce("Invalid tree destination");
        return false;
      }

      const nextChildren = [...siblings];

      nextChildren.splice(
        index === -1 ? nextChildren.length : index,
        0,
        updatedNode,
      );

      const finalTree = updateChildren(nextTree, parentId, () => nextChildren);

      setWorkspace((previous) => ({
        ...previous,
        tree: finalTree,
      }));

      announce(`${node.name} moved successfully`);
      return true;
    }

    setWorkspace((previous) => ({
      ...previous,
      tree: nextTree,
    }));

    announce(`${node.name} moved successfully`);
    return true;
  }

  function handleDragStart(event, data) {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", JSON.stringify(data));
    setDragged(data);
  }

  function handleDragEnd() {
    setDragged(null);
  }

  function handleDragOver(event, containerId) {
    event.preventDefault();

    const container = scrollRefs.current[containerId];

    if (!container) return;

    const rect = container.getBoundingClientRect();
    const edge = 45;
    const speed = 12;

    if (event.clientY < rect.top + edge) {
      container.scrollTop -= speed;
    } else if (event.clientY > rect.bottom - edge) {
      container.scrollTop += speed;
    }
  }

  function handleDropTask(event, destination, targetId = null) {
    event.preventDefault();
    event.stopPropagation();

    let data = dragged;

    try {
      data = data || JSON.parse(event.dataTransfer.getData("text/plain"));
    } catch {
      announce("Invalid drag operation");
      return;
    }

    if (!data || data.type !== "task") {
      announce("Invalid task drop");
      return;
    }

    moveTask(data.id, data.source, destination, targetId);
    setDragged(null);
  }

  function handleDropTree(event, parentId, beforeId = null) {
    event.preventDefault();

    let data = dragged;

    try {
      data = data || JSON.parse(event.dataTransfer.getData("text/plain"));
    } catch {
      announce("Invalid tree operation");
      return;
    }

    if (!data || data.type !== "tree") {
      announce("Invalid tree drop");
      return;
    }

    moveTreeNode(data.id, parentId, beforeId);
    setDragged(null);
  }

  function handleTaskKeyboard(event, task, listId, index) {
    if (!event.altKey) return;

    let destination = listId;
    let targetId = null;

    if (event.key === "ArrowUp" && index > 0) {
      targetId = workspace.lists[listId][index - 1].id;
    } else if (
      event.key === "ArrowDown" &&
      index < workspace.lists[listId].length - 1
    ) {
      targetId = workspace.lists[listId][index + 1].id;
      const next = workspace.lists[listId][index + 1];
      targetId = workspace.lists[listId][index].id === next.id ? null : next.id;
    } else if (event.key === "ArrowLeft") {
      destination = "todo";
    } else if (event.key === "ArrowRight") {
      destination = "done";
    } else {
      return;
    }

    event.preventDefault();

    moveTask(task.id, listId, destination, targetId);
  }

  function handleTreeKeyboard(event, node, parentId) {
    if (!event.altKey) return;

    const parent = parentId ? findNode(workspace.tree, parentId) : null;

    const siblings = parent ? parent.children || [] : workspace.tree;

    if (event.key === "ArrowRight") {
      event.preventDefault();

      const destination = siblings.find(
        (candidate) =>
          candidate.id !== node.id &&
          candidate.type === "folder" &&
          !containsNode(node, candidate.id),
      );

      if (!destination) {
        announce("No valid destination folder available");
        return;
      }

      moveTreeNode(node.id, destination.id);
    }

    if (event.key === "ArrowLeft" && parentId) {
      event.preventDefault();

      const grandparent = findParent(workspace.tree, parentId);

      moveTreeNode(node.id, grandparent?.id || null);
    }
  }

  function findParent(nodes, childId, parent = null) {
    for (const node of nodes) {
      if (node.id === childId) return parent;

      const found = findParent(node.children || [], childId, node);

      if (found) return found;
    }

    return null;
  }

  function toggleFolder(id) {
    setExpanded((previous) => {
      const next = new Set(previous);

      if (next.has(id)) next.delete(id);
      else next.add(id);

      return next;
    });
  }

  function renderTree(nodes, parentId = null, depth = 0) {
    return nodes.map((node) => {
      const isOpen = expanded.has(node.id);

      return (
        <div key={node.id}>
          <div
            draggable
            data-testid={`tree-node-${node.id}`}
            data-node-id={node.id}
            onDragStart={(event) =>
              handleDragStart(event, {
                type: "tree",
                id: node.id,
              })
            }
            onDragEnd={handleDragEnd}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) =>
              handleDropTree(event, node.type === "folder" ? node.id : parentId)
            }
            onKeyDown={(event) => handleTreeKeyboard(event, node, parentId)}
            onClick={() => setSelected(node.id)}
            tabIndex={0}
            role="treeitem"
            aria-expanded={node.type === "folder" ? isOpen : undefined}
            aria-selected={selected === node.id}
            style={{
              marginLeft: depth * 18,
              padding: "9px 10px",
              marginBottom: 4,
              borderRadius: 7,
              background: selected === node.id ? "#dbeafe" : "#f8fafc",
              border: "1px solid #e2e8f0",
              cursor: "grab",
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            {node.type === "folder" ? (
              <button
                type="button"
                aria-label={`${isOpen ? "Collapse" : "Expand"} ${node.name}`}
                onClick={(event) => {
                  event.stopPropagation();
                  toggleFolder(node.id);
                }}
              >
                {isOpen ? "−" : "+"}
              </button>
            ) : (
              <span aria-hidden="true">📄</span>
            )}

            <span>{node.name}</span>
            <span style={{ marginLeft: "auto", color: "#64748b" }}>
              {node.type}
            </span>
          </div>

          {node.type === "folder" &&
            isOpen &&
            renderTree(node.children || [], node.id, depth + 1)}
        </div>
      );
    });
  }

  return (
    <main
      data-testid="drag-drop-workspace"
      style={{
        fontFamily: "Arial, sans-serif",
        maxWidth: 1200,
        margin: "30px auto",
        padding: 20,
        color: "#1e293b",
      }}
    >
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
          marginBottom: 24,
        }}
      >
        <div>
          <h1 style={{ marginBottom: 5 }}>Workspace</h1>
          <p style={{ color: "#64748b", margin: 0 }}>
            Organize tasks and manage your project hierarchy.
          </p>
        </div>

        <button
          data-testid="reset-workspace"
          onClick={resetWorkspace}
          type="button"
          style={{
            padding: "10px 16px",
            borderRadius: 7,
            border: "1px solid #cbd5e1",
            background: "white",
            cursor: "pointer",
          }}
        >
          Reset workspace
        </button>
      </header>

      <section
        data-testid="workspace-list"
        aria-label="Workspace task lists"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
          gap: 16,
          marginBottom: 32,
        }}
      >
        {Object.entries(workspace.lists).map(([listId, items]) => (
          <section
            key={listId}
            ref={(element) => {
              scrollRefs.current[listId] = element;
            }}
            onDragOver={(event) => handleDragOver(event, listId)}
            onDrop={(event) => handleDropTask(event, listId)}
            aria-label={listLabels[listId]}
            style={{
              background: "#f1f5f9",
              borderRadius: 10,
              padding: 14,
              minHeight: 220,
              maxHeight: 420,
              overflowY: "auto",
              borderTop: `4px solid ${colors[listId]}`,
            }}
          >
            <h2 style={{ fontSize: 17 }}>
              {listLabels[listId]} ({items.length})
            </h2>

            {items.map((task, index) => (
              <article
                key={task.id}
                data-testid={`task-${task.id}`}
                draggable
                onDragStart={(event) =>
                  handleDragStart(event, {
                    type: "task",
                    id: task.id,
                    source: listId,
                  })
                }
                onDragEnd={handleDragEnd}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => handleDropTask(event, listId, task.id)}
                onKeyDown={(event) =>
                  handleTaskKeyboard(event, task, listId, index)
                }
                tabIndex={0}
                style={{
                  background: "white",
                  padding: 12,
                  borderRadius: 8,
                  marginBottom: 10,
                  border: "1px solid #e2e8f0",
                  cursor: "grab",
                }}
              >
                <strong>{task.title}</strong>

                <div
                  style={{
                    fontSize: 12,
                    color: "#64748b",
                    marginTop: 7,
                  }}
                >
                  Alt + ↑ / ↓ to reorder
                </div>
              </article>
            ))}

            {items.length === 0 && (
              <p style={{ color: "#64748b" }}>Drop tasks here</p>
            )}
          </section>
        ))}
      </section>

      <section
        data-testid="workspace-tree"
        aria-label="Nested workspace tree"
        style={{
          padding: 20,
          border: "1px solid #e2e8f0",
          borderRadius: 10,
          background: "white",
        }}
      >
        <h2>Workspace hierarchy</h2>

        <p style={{ color: "#64748b", fontSize: 13 }}>
          Drag nodes into folders to change their parent. Use Alt + Arrow keys
          for keyboard movement.
        </p>

        <div role="tree" aria-label="Project folders">
          {renderTree(workspace.tree)}
        </div>
      </section>

      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        data-testid="workspace-status"
        style={{
          marginTop: 20,
          padding: 12,
          borderRadius: 8,
          background: "#eff6ff",
          color: "#1d4ed8",
        }}
      >
        {message}
      </div>
    </main>
  );
}

export default App;
