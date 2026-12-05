import React, { useCallback, useEffect, useRef, useState } from "react";

const MEDIA = [
  {
    id: "mountains",
    type: "image",
    title: "Mountain landscape",
    src: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=1600",
    alt: "Mountain landscape beneath an open sky",
  },
  {
    id: "ocean",
    type: "image",
    title: "Ocean coast",
    src: "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?w=1600",
    alt: "Ocean waves along the coast",
  },
  {
    id: "forest",
    type: "image",
    title: "Forest",
    src: "https://images.unsplash.com/photo-1448375240586-882707db888b?w=1600",
    alt: "Sunlight filtering through a forest",
  },
  {
    id: "video",
    type: "video",
    title: "Nature video",
    src: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
    poster:
      "https://images.unsplash.com/photo-1490750967868-88aa4486c946?w=1200",
    alt: "Flower video preview",
  },
];

const MIN_SCALE = 1;
const MAX_SCALE = 4;
const SCALE_STEP = 0.25;
const SWIPE_THRESHOLD = 65;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function getDistance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function stopVideo(video) {
  if (!video || video.tagName !== "VIDEO") return;

  try {
    if (typeof video.pause === "function") {
      video.pause();
    }
  } catch {}

  try {
    video.currentTime = 0;
  } catch {}
}

function getPointerPoint(event) {
  return {
    x: Number(event.clientX ?? 0),
    y: Number(event.clientY ?? 0),
  };
}

export function App() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });

  const stageRef = useRef(null);
  const mediaRef = useRef(null);
  const pointersRef = useRef(new Map());
  const gestureRef = useRef(null);
  const previousFocusRef = useRef(null);
  const activeIndexRef = useRef(activeIndex);

  const activeMedia = MEDIA[activeIndex];

  useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);

  const resetView = useCallback(() => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
    gestureRef.current = null;
  }, []);

  const openViewer = useCallback((index) => {
    stopVideo(mediaRef.current);

    previousFocusRef.current = document.activeElement;
    setActiveIndex(index);
    setIsOpen(true);
    setScale(1);
    setPosition({ x: 0, y: 0 });
    pointersRef.current.clear();
    gestureRef.current = null;
  }, []);

  const closeViewer = useCallback(() => {
    stopVideo(mediaRef.current);

    setIsOpen(false);
    resetView();
    pointersRef.current.clear();

    requestAnimationFrame(() => {
      previousFocusRef.current?.focus?.();
    });
  }, [resetView]);

  const navigate = useCallback(
    (direction) => {
      stopVideo(mediaRef.current);

      setActiveIndex(
        (current) => (current + direction + MEDIA.length) % MEDIA.length,
      );

      resetView();
      pointersRef.current.clear();
    },
    [resetView],
  );

  const changeScale = useCallback((nextScale) => {
    const bounded = clamp(nextScale, MIN_SCALE, MAX_SCALE);
    setScale(bounded);

    if (bounded === MIN_SCALE) {
      setPosition({ x: 0, y: 0 });
    }
  }, []);

  const zoomBy = useCallback((amount) => {
    setScale((current) => {
      const next = clamp(current + amount, MIN_SCALE, MAX_SCALE);

      if (next === MIN_SCALE) {
        setPosition({ x: 0, y: 0 });
      }

      return next;
    });
  }, []);

  const constrainPosition = useCallback(
    (x, y, nextScale = scale) => {
      const stage = stageRef.current;
      const media = mediaRef.current;

      if (!stage || !media || nextScale <= MIN_SCALE) {
        return { x: 0, y: 0 };
      }

      const stageRect = stage.getBoundingClientRect();
      const mediaRect = media.getBoundingClientRect();

      const baseWidth = mediaRect.width / scale;
      const baseHeight = mediaRect.height / scale;

      const scaledWidth = baseWidth * nextScale;
      const scaledHeight = baseHeight * nextScale;

      const maxX = Math.max(0, (scaledWidth - stageRect.width) / 2);
      const maxY = Math.max(0, (scaledHeight - stageRect.height) / 2);

      return {
        x: clamp(x, -maxX, maxX),
        y: clamp(y, -maxY, maxY),
      };
    },
    [scale],
  );

  const onPointerDown = (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;

    const pointerId = event.pointerId ?? 1;
    const point = getPointerPoint(event);

    event.currentTarget.setPointerCapture?.(pointerId);
    pointersRef.current.set(pointerId, point);

    if (pointersRef.current.size === 1) {
      gestureRef.current = {
        type: "pending",
        start: point,
        origin: position,
      };
    } else if (pointersRef.current.size === 2) {
      const [a, b] = [...pointersRef.current.values()];

      gestureRef.current = {
        type: "pinch",
        distance: getDistance(a, b),
        initialScale: scale,
        midpoint: {
          x: (a.x + b.x) / 2,
          y: (a.y + b.y) / 2,
        },
      };
    }
  };

  const onPointerMove = (event) => {
    const pointerId = event.pointerId ?? 1;

    if (!pointersRef.current.has(pointerId)) return;

    const point = getPointerPoint(event);
    pointersRef.current.set(pointerId, point);

    const gesture = gestureRef.current;

    if (!gesture) return;

    if (pointersRef.current.size >= 2 && gesture.type === "pinch") {
      const [a, b] = [...pointersRef.current.values()];
      const distance = getDistance(a, b);

      const ratio = gesture.distance > 0 ? distance / gesture.distance : 1;

      const nextScale = clamp(
        gesture.initialScale * ratio,
        MIN_SCALE,
        MAX_SCALE,
      );

      setScale(nextScale);

      setPosition((current) =>
        constrainPosition(current.x, current.y, nextScale),
      );

      return;
    }

    if (pointersRef.current.size !== 1) return;

    const dx = point.x - gesture.start.x;
    const dy = point.y - gesture.start.y;

    if (scale > MIN_SCALE) {
      gestureRef.current = {
        ...gesture,
        type: "pan",
      };

      setPosition(
        constrainPosition(gesture.origin.x + dx, gesture.origin.y + dy),
      );
    } else {
      gestureRef.current = {
        ...gesture,
        type: "swipe",
      };
    }
  };

  const onPointerUp = (event) => {
    const pointerId = event.pointerId ?? 1;
    const gesture = gestureRef.current;
    const point = pointersRef.current.get(pointerId);

    if (gesture?.type === "swipe" && point && scale === MIN_SCALE) {
      const dx = point.x - gesture.start.x;
      const dy = point.y - gesture.start.y;

      if (Math.abs(dx) >= SWIPE_THRESHOLD && Math.abs(dx) > Math.abs(dy)) {
        navigate(dx < 0 ? 1 : -1);
      }
    }

    pointersRef.current.delete(pointerId);

    if (pointersRef.current.size === 1) {
      const remaining = [...pointersRef.current.values()][0];

      gestureRef.current = {
        type: scale > MIN_SCALE ? "pan" : "pending",
        start: remaining,
        origin: position,
      };
    } else {
      gestureRef.current = null;
    }
  };

  const onPointerCancel = (event) => {
    pointersRef.current.delete(event.pointerId ?? 1);
    gestureRef.current = null;
  };

  const onWheel = (event) => {
    event.preventDefault();
    zoomBy(event.deltaY < 0 ? SCALE_STEP : -SCALE_STEP);
  };

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      const target = event.target;

      const isEditable =
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

      if (isEditable) return;

      switch (event.key) {
        case "Escape":
          event.preventDefault();
          closeViewer();
          break;

        case "ArrowLeft":
          event.preventDefault();
          navigate(-1);
          break;

        case "ArrowRight":
          event.preventDefault();
          navigate(1);
          break;

        case "+":
        case "=":
          event.preventDefault();
          zoomBy(SCALE_STEP);
          break;

        case "-":
          event.preventDefault();
          zoomBy(-SCALE_STEP);
          break;

        case "0":
          event.preventDefault();
          resetView();
          break;

        default:
          break;
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, closeViewer, navigate, zoomBy, resetView]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
      pointersRef.current.clear();
      gestureRef.current = null;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const frame = requestAnimationFrame(() => {
      document.querySelector("[data-testid='close-viewer']")?.focus();
    });

    return () => cancelAnimationFrame(frame);
  }, [isOpen]);

  const buttonStyle = {
    border: "1px solid #475569",
    background: "#1e293b",
    color: "#fff",
    borderRadius: 8,
    padding: "10px 14px",
    cursor: "pointer",
    fontSize: 14,
  };

  const galleryStyle = {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
    gap: 16,
    marginTop: 24,
  };

  return (
    <main
      data-testid="gesture-media-viewer"
      style={{
        minHeight: "100vh",
        background: "#0f172a",
        color: "#f8fafc",
        padding: "clamp(16px, 4vw, 40px)",
        fontFamily: "system-ui, sans-serif",
      }}
    >
      <header>
        <h1 style={{ margin: 0 }}>Media Gallery</h1>
        <p style={{ color: "#cbd5e1" }}>
          Select an item to preview, zoom, pan, or navigate.
        </p>
      </header>

      <section
        data-testid="media-gallery"
        aria-label="Media gallery"
        style={galleryStyle}
      >
        {MEDIA.map((item, index) => (
          <button
            key={item.id}
            data-testid={`media-item-${index}`}
            type="button"
            onClick={() => openViewer(index)}
            aria-label={`Open ${item.title}`}
            style={{
              ...buttonStyle,
              padding: 8,
              textAlign: "left",
              overflow: "hidden",
            }}
          >
            <img
              src={item.poster || item.src}
              alt={item.alt}
              style={{
                display: "block",
                width: "100%",
                height: 145,
                objectFit: "cover",
                borderRadius: 5,
              }}
            />

            <span style={{ display: "block", padding: "10px 4px 4px" }}>
              {item.title}
              {item.type === "video" ? " · Video" : ""}
            </span>
          </button>
        ))}
      </section>

      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${activeMedia.title} viewer`}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(2, 6, 23, 0.97)",
            display: "flex",
            flexDirection: "column",
            padding: "12px",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 8,
              flexWrap: "wrap",
            }}
          >
            <span aria-live="polite">
              {activeMedia.title} ({activeIndex + 1}/{MEDIA.length})
            </span>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                data-testid="zoom-out"
                type="button"
                aria-label="Zoom out"
                style={buttonStyle}
                onClick={() => zoomBy(-SCALE_STEP)}
                disabled={scale <= MIN_SCALE}
              >
                −
              </button>

              <button
                data-testid="zoom-in"
                type="button"
                aria-label="Zoom in"
                style={buttonStyle}
                onClick={() => zoomBy(SCALE_STEP)}
                disabled={scale >= MAX_SCALE}
              >
                +
              </button>

              <button
                data-testid="reset-view"
                type="button"
                aria-label="Reset view"
                style={buttonStyle}
                onClick={resetView}
              >
                Reset
              </button>

              <button
                data-testid="close-viewer"
                type="button"
                aria-label="Close viewer"
                style={buttonStyle}
                onClick={closeViewer}
              >
                Close
              </button>
            </div>
          </div>

          <div
            ref={stageRef}
            data-testid="media-stage"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerCancel}
            onWheel={onWheel}
            style={{
              flex: 1,
              minHeight: 0,
              margin: "12px 0",
              overflow: "hidden",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              touchAction: "none",
              cursor: scale > 1 ? "grab" : "default",
              userSelect: "none",
              position: "relative",
            }}
          >
            {activeMedia.type === "video" ? (
              <video
                key={activeMedia.id}
                ref={mediaRef}
                data-testid="viewer-media"
                src={activeMedia.src}
                poster={activeMedia.poster}
                aria-label={activeMedia.alt}
                controls
                playsInline
                style={{
                  maxWidth: "100%",
                  maxHeight: "100%",
                  transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
                  transformOrigin: "center",
                  objectFit: "contain",
                }}
              />
            ) : (
              <img
                key={activeMedia.id}
                ref={mediaRef}
                data-testid="viewer-media"
                src={activeMedia.src}
                alt={activeMedia.alt}
                draggable="false"
                style={{
                  maxWidth: "100%",
                  maxHeight: "100%",
                  objectFit: "contain",
                  transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
                  transformOrigin: "center",
                  pointerEvents: "none",
                }}
              />
            )}
          </div>

          <footer
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <button
              data-testid="previous-media"
              type="button"
              aria-label="Previous media"
              style={buttonStyle}
              onClick={() => navigate(-1)}
            >
              ← Previous
            </button>

            <span data-testid="zoom-level" aria-live="polite">
              {Math.round(scale * 100)}%
            </span>

            <button
              data-testid="next-media"
              type="button"
              aria-label="Next media"
              style={buttonStyle}
              onClick={() => navigate(1)}
            >
              Next →
            </button>
          </footer>
        </div>
      )}
    </main>
  );
}

export default App;
