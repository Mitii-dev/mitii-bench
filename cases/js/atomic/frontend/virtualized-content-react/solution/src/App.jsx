import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

const TOTAL_ITEMS = 1000;
const INITIAL_ITEMS = 60;
const BATCH_SIZE = 50;
const OVERSCAN = 300;
const VIEWPORT_HEIGHT = 620;

function createItems(start, count) {
  return Array.from({ length: count }, (_, index) => {
    const id = start + index + 1;

    return {
      id: String(id),
      title: `Content Item ${id}`,
      description: `This is a description for content item ${id}.`,
      height: 110 + ((id * 37) % 5) * 32,
    };
  });
}

function calculateLayout(items, mode, width) {
  const gap = 16;
  const columns =
    mode === "list" ? 1 : Math.max(1, Math.floor((width + gap) / 280));

  const itemWidth = (width - gap * (columns - 1)) / columns;

  const positions = [];

  if (mode === "masonry") {
    const heights = Array(columns).fill(0);

    items.forEach((item, index) => {
      const column = heights.indexOf(Math.min(...heights));
      const height = item.height + 35;

      positions.push({
        index,
        x: column * (itemWidth + gap),
        y: heights[column],
        width: itemWidth,
        height,
      });

      heights[column] += height + gap;
    });

    return {
      positions,
      totalHeight: Math.max(0, ...heights),
      columns,
    };
  }

  if (mode === "list") {
    let y = 0;

    items.forEach((item, index) => {
      const height = item.height;

      positions.push({
        index,
        x: 0,
        y,
        width,
        height,
      });

      y += height + gap;
    });

    return {
      positions,
      totalHeight: y,
      columns,
    };
  }

  let y = 0;

  for (let start = 0; start < items.length; start += columns) {
    const row = items.slice(start, start + columns);
    const rowHeight = Math.max(...row.map((item) => item.height + 35));

    row.forEach((item, offset) => {
      positions.push({
        index: start + offset,
        x: offset * (itemWidth + gap),
        y,
        width: itemWidth,
        height: rowHeight,
      });
    });

    y += rowHeight + gap;
  }

  return {
    positions,
    totalHeight: y,
    columns,
  };
}

export function App() {
  const [items, setItems] = useState(() => createItems(0, INITIAL_ITEMS));
  const [layout, setLayout] = useState("list");
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportWidth, setViewportWidth] = useState(900);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(0);
  const [selectedId, setSelectedId] = useState(null);

  const viewportRef = useRef(null);
  const itemRefs = useRef(new Map());
  const loadingRef = useRef(false);
  const timerRef = useRef(null);

  const hasMore = items.length < TOTAL_ITEMS;

  const geometry = useMemo(
    () => calculateLayout(items, layout, viewportWidth),
    [items, layout, viewportWidth],
  );

  const visibleItems = useMemo(() => {
    const start = Math.max(0, scrollTop - OVERSCAN);
    const end = scrollTop + VIEWPORT_HEIGHT + OVERSCAN;

    return geometry.positions.filter(
      (position) => position.y + position.height >= start && position.y <= end,
    );
  }, [geometry, scrollTop]);

  useEffect(() => {
    const updateWidth = () => {
      if (viewportRef.current) {
        setViewportWidth(viewportRef.current.clientWidth || window.innerWidth);
      }
    };

    updateWidth();
    window.addEventListener("resize", updateWidth);

    return () => {
      window.removeEventListener("resize", updateWidth);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const element = itemRefs.current.get(focusedIndex);

    if (element) {
      element.focus({ preventScroll: true });
    }
  }, [focusedIndex, visibleItems]);

  const loadMore = useCallback(() => {
    if (loadingRef.current || items.length >= TOTAL_ITEMS) {
      return;
    }

    loadingRef.current = true;
    setLoading(true);
    setError(false);

    timerRef.current = setTimeout(() => {
      setItems((current) => {
        const remaining = TOTAL_ITEMS - current.length;
        const count = Math.min(BATCH_SIZE, remaining);

        return [...current, ...createItems(current.length, count)];
      });

      loadingRef.current = false;
      setLoading(false);
    }, 150);
  }, [items.length]);

  const handleScroll = useCallback(
    (event) => {
      const element = event.currentTarget;
      const nextScrollTop = element.scrollTop;

      setScrollTop(nextScrollTop);

      const height = element.clientHeight || VIEWPORT_HEIGHT;

      if (nextScrollTop + height >= geometry.totalHeight - 200) {
        loadMore();
      }
    },
    [geometry.totalHeight, loadMore],
  );

  const scrollToIndex = useCallback(
    (index) => {
      const position = geometry.positions[index];

      if (!position || !viewportRef.current) return;

      const viewport = viewportRef.current;
      const currentTop = viewport.scrollTop;
      const currentBottom = currentTop + VIEWPORT_HEIGHT;

      if (position.y < currentTop) {
        viewport.scrollTop = position.y;
      } else if (position.y + position.height > currentBottom) {
        viewport.scrollTop = position.y + position.height - VIEWPORT_HEIGHT;
      }

      setScrollTop(viewport.scrollTop);
    },
    [geometry],
  );

  const handleKeyDown = (event) => {
    let next = focusedIndex;
    const columns = geometry.columns;

    switch (event.key) {
      case "ArrowDown":
        next += columns;
        break;
      case "ArrowUp":
        next -= columns;
        break;
      case "ArrowRight":
        next += 1;
        break;
      case "ArrowLeft":
        next -= 1;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = items.length - 1;
        break;
      case "Enter":
        setSelectedId(items[focusedIndex]?.id ?? null);
        return;
      default:
        return;
    }

    event.preventDefault();

    next = Math.max(0, Math.min(items.length - 1, next));

    setFocusedIndex(next);
    scrollToIndex(next);
  };

  const changeLayout = (nextLayout) => {
    const currentScroll = viewportRef.current?.scrollTop ?? 0;

    setLayout(nextLayout);

    requestAnimationFrame(() => {
      if (viewportRef.current) {
        viewportRef.current.scrollTop = currentScroll;
        setScrollTop(currentScroll);
      }
    });
  };

  const retryLoading = () => {
    setError(false);
    loadMore();
  };

  return (
    <main
      data-testid="content-browser"
      style={{
        minHeight: "100vh",
        padding: 24,
        background: "#101827",
        color: "#f8fafc",
        fontFamily: "system-ui, sans-serif",
      }}
    >
      <header>
        <h1>Virtualized Content</h1>

        <p>Browse a large collection of virtualized content.</p>

        <span data-testid="content-count">
          {items.length} / {TOTAL_ITEMS} items
        </span>
      </header>

      <section
        data-testid="layout-controls"
        aria-label="Content layouts"
        style={{
          display: "flex",
          gap: 10,
          margin: "20px 0",
          flexWrap: "wrap",
        }}
      >
        {["list", "grid", "masonry"].map((mode) => (
          <button
            key={mode}
            type="button"
            data-testid={`layout-${mode}`}
            aria-pressed={layout === mode}
            onClick={() => changeLayout(mode)}
          >
            {mode.charAt(0).toUpperCase() + mode.slice(1)}
          </button>
        ))}
      </section>

      <div data-testid="loading-indicator" hidden aria-live="polite">
        Loading content...
      </div>

      {items.length === 0 && (
        <div data-testid="empty-state">No content available.</div>
      )}

      <section
        ref={viewportRef}
        data-testid="content-viewport"
        aria-label="Content viewport"
        tabIndex={0}
        onScroll={handleScroll}
        onKeyDown={handleKeyDown}
        style={{
          height: VIEWPORT_HEIGHT,
          overflowY: "auto",
          position: "relative",
          border: "1px solid #334155",
          borderRadius: 12,
          background: "#172235",
        }}
      >
        <div
          data-testid={
            layout === "list"
              ? "content-list"
              : layout === "grid"
                ? "content-grid"
                : "content-masonry"
          }
          style={{
            height: geometry.totalHeight,
            position: "relative",
            minWidth: "100%",
          }}
        >
          {visibleItems.map((position) => {
            const item = items[position.index];

            return (
              <article
                key={item.id}
                ref={(element) => {
                  if (element) {
                    itemRefs.current.set(position.index, element);
                  } else {
                    itemRefs.current.delete(position.index);
                  }
                }}
                data-testid="content-item"
                data-testid-id={item.id}
                data-item-id={item.id}
                data-focused={
                  focusedIndex === position.index ? "true" : "false"
                }
                data-selected={selectedId === item.id ? "true" : "false"}
                id={`content-item-${item.id}`}
                tabIndex={focusedIndex === position.index ? 0 : -1}
                role="button"
                aria-label={item.title}
                aria-pressed={selectedId === item.id}
                onClick={() => {
                  setFocusedIndex(position.index);
                  setSelectedId(item.id);
                }}
                style={{
                  position: "absolute",
                  left: position.x,
                  top: position.y,
                  width: position.width,
                  height: position.height,
                  boxSizing: "border-box",
                  padding: 16,
                  overflow: "hidden",
                  borderRadius: 10,
                  border:
                    focusedIndex === position.index
                      ? "2px solid #38bdf8"
                      : "1px solid #475569",
                  background: "#26364d",
                  color: "#f8fafc",
                  cursor: "pointer",
                }}
              >
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </article>
            );
          })}
        </div>
      </section>

      {loading && (
        <p data-testid="infinite-loading-indicator" aria-live="polite">
          Loading more content...
        </p>
      )}

      {error && (
        <div data-testid="loading-error" role="alert">
          Unable to load content.
          <button
            data-testid="retry-loading"
            type="button"
            onClick={retryLoading}
          >
            Retry
          </button>
        </div>
      )}

      {!hasMore && (
        <p data-testid="end-of-content">
          You have reached the end of the content.
        </p>
      )}
    </main>
  );
}

export default App;
