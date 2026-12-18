import { useRef, useState } from "react";

const treeData = [
  {
    id: "engineering",
    label: "Engineering",
    children: [
      {
        id: "frontend",
        label: "Frontend",
        children: [
          { id: "react", label: "React" },
          { id: "vue", label: "Vue" },
        ],
      },
      {
        id: "backend",
        label: "Backend",
        children: [{ id: "node", label: "Node.js" }],
      },
    ],
  },
  {
    id: "design",
    label: "Design",
    children: [
      { id: "research", label: "Research" },
      { id: "visual-design", label: "Visual Design" },
    ],
  },
];

function getVisibleNodes(nodes, expandedIds, parentId = null) {
  return nodes.flatMap((node) => {
    const current = [{ ...node, parentId }];

    if (node.children && expandedIds.has(node.id)) {
      current.push(...getVisibleNodes(node.children, expandedIds, node.id));
    }

    return current;
  });
}

export function App() {
  const [expandedIds, setExpandedIds] = useState(
    new Set(["engineering", "frontend", "backend"]),
  );
  const [focusedId, setFocusedId] = useState("engineering");

  const itemRefs = useRef(new Map());

  const visibleNodes = getVisibleNodes(treeData, expandedIds);

  const focusNode = (id) => {
    const element = itemRefs.current.get(id);

    if (!element) return;

    element.focus();
    setFocusedId(id);
  };

  const toggleExpanded = (id, expanded) => {
    setExpandedIds((current) => {
      const next = new Set(current);

      if (expanded) {
        next.add(id);
      } else {
        next.delete(id);
      }

      return next;
    });
  };

  const handleKeyDown = (event) => {
    const currentIndex = visibleNodes.findIndex(
      (node) => itemRefs.current.get(node.id) === document.activeElement,
    );

    if (currentIndex === -1) return;

    const node = visibleNodes[currentIndex];
    const hasChildren = Boolean(node.children?.length);
    const isExpanded = expandedIds.has(node.id);

    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        if (currentIndex < visibleNodes.length - 1) {
          focusNode(visibleNodes[currentIndex + 1].id);
        }
        break;

      case "ArrowUp":
        event.preventDefault();
        if (currentIndex > 0) {
          focusNode(visibleNodes[currentIndex - 1].id);
        }
        break;

      case "ArrowRight":
        if (!hasChildren) return;

        event.preventDefault();

        if (!isExpanded) {
          toggleExpanded(node.id, true);
        } else {
          const firstChild = visibleNodes[currentIndex + 1];

          if (firstChild?.parentId === node.id) {
            focusNode(firstChild.id);
          }
        }
        break;

      case "ArrowLeft":
        event.preventDefault();

        if (hasChildren && isExpanded) {
          toggleExpanded(node.id, false);
        } else if (node.parentId) {
          focusNode(node.parentId);
        }
        break;

      case "Home":
        event.preventDefault();
        focusNode(visibleNodes[0].id);
        break;

      case "End":
        event.preventDefault();
        focusNode(visibleNodes[visibleNodes.length - 1].id);
        break;

      default:
        break;
    }
  };

  const renderNodes = (nodes) => (
    <ul role="group">
      {nodes.map((node) => {
        const hasChildren = Boolean(node.children?.length);
        const isExpanded = expandedIds.has(node.id);

        return (
          <li
            key={node.id}
            ref={(element) => {
              if (element) {
                itemRefs.current.set(node.id, element);
              } else {
                itemRefs.current.delete(node.id);
              }
            }}
            role="treeitem"
            aria-label={node.label}
            aria-expanded={hasChildren ? isExpanded : undefined}
            tabIndex={focusedId === node.id ? 0 : -1}
            onFocus={() => setFocusedId(node.id)}
          >
            {node.label}
            {hasChildren && isExpanded ? renderNodes(node.children) : null}
          </li>
        );
      })}
    </ul>
  );

  return (
    <main>
      <h1>Project Files</h1>
      <div role="tree" aria-label="Project files" onKeyDown={handleKeyDown}>
        {renderNodes(treeData)}
      </div>
    </main>
  );
}
