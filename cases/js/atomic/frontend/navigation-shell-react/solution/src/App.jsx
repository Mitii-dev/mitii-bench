import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

const ROUTES = [
  { path: "/home", label: "Home", group: "Main" },
  { path: "/projects", label: "Projects", group: "Main" },
  {
    path: "/projects/active",
    label: "Active projects",
    parent: "/projects",
    group: "Projects",
  },
  {
    path: "/projects/archived",
    label: "Archived projects",
    parent: "/projects",
    group: "Projects",
  },
  { path: "/reports", label: "Reports", group: "Main" },
  {
    path: "/reports/usage",
    label: "Usage report",
    parent: "/reports",
    group: "Reports",
  },
  {
    path: "/reports/activity",
    label: "Activity report",
    parent: "/reports",
    group: "Reports",
  },
  { path: "/settings", label: "Settings", group: "Main" },
  {
    path: "/settings/profile",
    label: "Profile",
    parent: "/settings",
    group: "Settings",
  },
  {
    path: "/settings/preferences",
    label: "Preferences",
    parent: "/settings",
    group: "Settings",
  },
];

const MAIN_ROUTES = ROUTES.filter((route) => route.group === "Main");
const OVERFLOW_ROUTES = ROUTES.filter((route) => route.parent);

function normalizePath(path) {
  if (!path || path === "/") return "/home";
  const normalized = path.replace(/\/+$/, "");
  return normalized || "/home";
}

function readLocation() {
  return {
    path: normalizePath(window.location.pathname),
    search: new URLSearchParams(window.location.search).get("q") || "",
    tab: new URLSearchParams(window.location.search).get("tab") || "",
  };
}

function routeFor(path) {
  return ROUTES.find((route) => route.path === path) || null;
}

function routeAncestors(path) {
  const route = routeFor(path);
  if (!route) return [];

  const ancestors = [];
  let current = route;

  while (current) {
    ancestors.unshift(current);
    current = current.parent ? routeFor(current.parent) : null;
  }

  return ancestors;
}

const css = `
  * { box-sizing: border-box; }
  .nav-link:focus-visible, .nav-action:focus-visible, .nav-input:focus-visible,
  .nav-tab:focus-visible {
    outline: 3px solid #8ab4ff;
    outline-offset: 3px;
  }
  .nav-link:hover, .nav-action:hover { background: #edf2fa; }
  .nav-link[aria-current="page"] { background: #e7efff; color: #174ea6; font-weight: 700; }
  .nav-mobile { display: none; }
  .nav-desktop { display: flex; }
  .nav-overflow { position: relative; }
  .nav-overflow-panel {
    position: absolute; z-index: 5; top: calc(100% + 8px); right: 0;
    width: 230px; background: white; border: 1px solid #dce3ed;
    border-radius: 10px; padding: 8px; box-shadow: 0 12px 30px rgba(16,24,40,.13);
  }
  @media (max-width: 720px) {
    .nav-desktop { display: none !important; }
    .nav-mobile { display: flex !important; }
    .nav-layout { grid-template-columns: 1fr !important; }
    .nav-sidebar { display: none !important; }
    .nav-main { padding: 18px !important; }
    .nav-mobile-panel { display: flex !important; }
  }
`;

const base = {
  page: {
    minHeight: "100vh",
    background: "#f4f6fa",
    color: "#182230",
    fontFamily: "Inter, system-ui, sans-serif",
    padding: 20,
  },
  shell: {
    maxWidth: 1200,
    minHeight: "calc(100vh - 40px)",
    margin: "0 auto",
    background: "#fff",
    border: "1px solid #e0e6ef",
    borderRadius: 16,
    overflow: "hidden",
    boxShadow: "0 10px 32px rgba(20,35,55,.05)",
  },
  header: {
    minHeight: 68,
    padding: "12px 22px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
    borderBottom: "1px solid #e6eaf0",
  },
  brand: { fontWeight: 800, fontSize: 19, letterSpacing: "-.4px" },
  layout: {
    display: "grid",
    gridTemplateColumns: "230px minmax(0,1fr)",
    minHeight: 650,
  },
  sidebar: {
    background: "#fafbfd",
    borderRight: "1px solid #e6eaf0",
    padding: 16,
    display: "flex",
    flexDirection: "column",
    gap: 6,
  },
  main: { minWidth: 0, padding: 28 },
  link: {
    display: "block",
    width: "100%",
    textDecoration: "none",
    color: "#344054",
    border: "1px solid transparent",
    borderRadius: 9,
    padding: "10px 12px",
    fontSize: 14,
    cursor: "pointer",
    background: "transparent",
    textAlign: "left",
  },
  button: {
    border: "1px solid #d0d8e4",
    borderRadius: 9,
    background: "#fff",
    color: "#263548",
    padding: "9px 12px",
    cursor: "pointer",
    font: "inherit",
    fontSize: 14,
  },
  muted: { color: "#667085", fontSize: 13 },
  card: {
    border: "1px solid #e3e8ef",
    borderRadius: 12,
    padding: 20,
    marginTop: 18,
    background: "#fff",
  },
  input: {
    border: "1px solid #d0d8e4",
    borderRadius: 9,
    padding: "10px 12px",
    font: "inherit",
    fontSize: 14,
    width: "100%",
  },
};

export function App() {
  const initial = useRef(readLocation()).current;
  const [path, setPath] = useState(initial.path);
  const [query, setQuery] = useState(initial.search);
  const [reportTab, setReportTab] = useState(
    initial.tab === "activity" ? "activity" : "usage",
  );
  const [mobileOpen, setMobileOpen] = useState(false);
  const [overflowOpen, setOverflowOpen] = useState(false);
  const [transitioning, setTransitioning] = useState(false);
  const [transitionMessage, setTransitionMessage] = useState("Ready");
  const [notFoundPath, setNotFoundPath] = useState("");
  const navigationRefs = useRef([]);

  const currentRoute = routeFor(path);
  const breadcrumbs = useMemo(() => routeAncestors(path), [path]);
  const activeGroup = currentRoute?.group || "";

  const setRouteState = useCallback((nextPath) => {
    const normalized = normalizePath(nextPath);
    setPath(normalized);
    setNotFoundPath(routeFor(normalized) ? "" : normalized);
    setMobileOpen(false);
    setOverflowOpen(false);

    if (normalized === "/reports/usage") setReportTab("usage");
    if (normalized === "/reports/activity") setReportTab("activity");
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const location = readLocation();
      setRouteState(location.path);
      setQuery(location.search);
      if (location.tab === "activity" || location.tab === "usage") {
        setReportTab(location.tab);
      }
    };

    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [setRouteState]);

  const navigate = useCallback(
    (nextPath, options = {}) => {
      const normalized = normalizePath(nextPath);
      const nextUrl = new URL(window.location.href);
      nextUrl.pathname = normalized;

      if (options.tab) nextUrl.searchParams.set("tab", options.tab);
      else if (normalized.startsWith("/reports")) {
        nextUrl.searchParams.set("tab", reportTab);
      } else {
        nextUrl.searchParams.delete("tab");
      }

      if (query) nextUrl.searchParams.set("q", query);
      else nextUrl.searchParams.delete("q");

      const commit = () => {
        window.history.pushState(
          {},
          "",
          `${nextUrl.pathname}${nextUrl.search}`,
        );
        setRouteState(normalized);
      };

      setTransitionMessage("Transitioning");
      setTransitioning(true);

      try {
        if (typeof document.startViewTransition === "function") {
          const transition = document.startViewTransition(commit);
          Promise.resolve(transition?.finished)
            .catch(() => {})
            .finally(() => {
              setTransitioning(false);
              setTransitionMessage("Ready");
            });
        } else {
          commit();
          setTransitioning(false);
          setTransitionMessage("Ready");
        }
      } catch {
        commit();
        setTransitioning(false);
        setTransitionMessage("Ready");
      }
    },
    [query, reportTab, setRouteState],
  );

  const updateQuery = (value) => {
    setQuery(value);
    const params = new URLSearchParams(window.location.search);
    if (value) params.set("q", value);
    else params.delete("q");

    const next = `${window.location.pathname}${params.toString() ? `?${params}` : ""}`;
    window.history.replaceState({}, "", next);
  };

  const changeReportTab = (tab) => {
    setReportTab(tab);
    const params = new URLSearchParams(window.location.search);
    params.set("tab", tab);
    if (query) params.set("q", query);
    else params.delete("q");

    const targetPath =
      tab === "activity" ? "/reports/activity" : "/reports/usage";
    window.history.pushState({}, "", `${targetPath}?${params.toString()}`);
    setRouteState(targetPath);
  };

  const handleNavigationKeyDown = (event) => {
    const container = event.currentTarget.closest("nav, aside");
    const items = Array.from(
      container?.querySelectorAll('a.nav-link:not([aria-disabled="true"])') ||
        [],
    );

    const currentIndex = items.indexOf(event.currentTarget);
    if (currentIndex < 0 || items.length === 0) return;

    let nextIndex = null;

    if (event.key === "ArrowDown")
      nextIndex = (currentIndex + 1) % items.length;
    if (event.key === "ArrowUp")
      nextIndex = (currentIndex - 1 + items.length) % items.length;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = items.length - 1;

    if (event.key === "Escape") {
      setOverflowOpen(false);
      setMobileOpen(false);
      return;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      items[nextIndex]?.focus();
    }
  };

  const renderLink = (route, index, extraStyle = {}) => (
    <a
      key={route.path}
      ref={(element) => {
        navigationRefs.current[index] = element;
      }}
      href={route.path}
      className="nav-link"
      aria-current={path === route.path ? "page" : undefined}
      onClick={(event) => {
        if (
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        )
          return;
        event.preventDefault();
        navigate(route.path);
      }}
      onKeyDown={handleNavigationKeyDown}
      style={{ ...base.link, ...extraStyle }}
    >
      {route.label}
    </a>
  );

  const routeTitle = currentRoute?.label || "Page not found";

  return (
    <div style={base.page}>
      <style>{css}</style>

      <div data-testid="navigation-shell" style={base.shell}>
        <header style={base.header}>
          <div style={base.brand}>Northstar Workspace</div>

          <div
            className="nav-desktop"
            style={{ alignItems: "center", gap: 10 }}
          >
            <label
              htmlFor="nav-search"
              style={{ ...base.muted, whiteSpace: "nowrap" }}
            >
              Search navigation
            </label>
            <input
              id="nav-search"
              className="nav-input"
              data-testid="navigation-search"
              aria-label="Search navigation"
              placeholder="Search..."
              value={query}
              onChange={(event) => updateQuery(event.target.value)}
              style={{ ...base.input, width: 190 }}
            />

            <div className="nav-overflow">
              <button
                type="button"
                className="nav-action"
                data-testid="overflow-menu-toggle"
                aria-expanded={overflowOpen}
                aria-haspopup="menu"
                onClick={() => setOverflowOpen((open) => !open)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") setOverflowOpen(false);
                }}
                style={base.button}
              >
                More ▾
              </button>

              {overflowOpen && (
                <div
                  data-testid="overflow-menu"
                  role="menu"
                  aria-label="More navigation"
                  className="nav-overflow-panel"
                >
                  {OVERFLOW_ROUTES.map((route) => (
                    <a
                      key={route.path}
                      href={route.path}
                      role="menuitem"
                      className="nav-link"
                      onClick={(event) => {
                        event.preventDefault();
                        navigate(route.path);
                      }}
                      style={base.link}
                    >
                      {route.label}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            className="nav-mobile nav-action"
            data-testid="mobile-navigation-toggle"
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation-panel"
            onClick={() => setMobileOpen((open) => !open)}
            style={base.button}
          >
            {mobileOpen ? "Close menu" : "Menu"}
          </button>
        </header>

        {mobileOpen && (
          <nav
            id="mobile-navigation-panel"
            data-testid="mobile-navigation"
            className="nav-mobile-panel"
            aria-label="Mobile navigation"
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 4,
              padding: 14,
              borderBottom: "1px solid #e6eaf0",
            }}
          >
            {MAIN_ROUTES.map((route, index) => renderLink(route, index + 20))}
            <div style={{ padding: "8px 12px", ...base.muted }}>More pages</div>
            {OVERFLOW_ROUTES.map((route, index) =>
              renderLink(route, index + 30),
            )}
          </nav>
        )}

        <div className="nav-layout" style={base.layout}>
          <aside
            data-testid="desktop-navigation"
            className="nav-desktop nav-sidebar"
            aria-label="Desktop navigation"
            style={base.sidebar}
          >
            <span style={{ ...base.muted, padding: "8px 12px" }}>
              WORKSPACE
            </span>
            {MAIN_ROUTES.map((route, index) => renderLink(route, index))}
            <div style={{ borderTop: "1px solid #e6eaf0", margin: "12px 0" }} />
            <span style={{ ...base.muted, padding: "8px 12px" }}>
              {activeGroup.toUpperCase() || "PAGES"}
            </span>
            {OVERFLOW_ROUTES.filter((route) => route.group === activeGroup).map(
              (route, index) => renderLink(route, index + 10),
            )}
          </aside>

          <main className="nav-main" style={base.main}>
            <nav
              data-testid="breadcrumb-navigation"
              aria-label="Breadcrumb"
              style={{
                display: "flex",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 8,
                marginBottom: 22,
                fontSize: 13,
              }}
            >
              {breadcrumbs.map((crumb, index) => (
                <React.Fragment key={crumb.path}>
                  {index > 0 && (
                    <span aria-hidden="true" style={base.muted}>
                      /
                    </span>
                  )}
                  {index === breadcrumbs.length - 1 ? (
                    <span aria-current="page" style={{ fontWeight: 700 }}>
                      {crumb.label}
                    </span>
                  ) : (
                    <a
                      href={crumb.path}
                      onClick={(event) => {
                        event.preventDefault();
                        navigate(crumb.path);
                      }}
                      style={{ color: "#245fca", textDecoration: "none" }}
                    >
                      {crumb.label}
                    </a>
                  )}
                </React.Fragment>
              ))}
            </nav>

            <div
              data-testid="view-transition-status"
              role="status"
              aria-live="polite"
              style={{ ...base.muted, minHeight: 18 }}
            >
              {transitioning ? "Transitioning…" : transitionMessage}
            </div>

            <section data-testid="route-content" aria-label={routeTitle}>
              {notFoundPath || !currentRoute ? (
                <div data-testid="route-not-found" style={base.card}>
                  <h1>Page not found</h1>
                  <p style={base.muted}>
                    No page exists at <code>{notFoundPath || path}</code>.
                  </p>
                  <button
                    type="button"
                    style={base.button}
                    onClick={() => navigate("/home")}
                  >
                    Return home
                  </button>
                </div>
              ) : (
                <>
                  <h1 style={{ margin: "0 0 8px", fontSize: 28 }}>
                    {routeTitle}
                  </h1>
                  <p style={base.muted}>
                    Workspace /{" "}
                    {breadcrumbs.map((item) => item.label).join(" / ")}
                  </p>

                  {path.startsWith("/reports") ? (
                    <div style={base.card}>
                      <h2 style={{ marginTop: 0 }}>Reports</h2>
                      <div
                        role="tablist"
                        aria-label="Report type"
                        style={{ display: "flex", gap: 8, flexWrap: "wrap" }}
                      >
                        <button
                          type="button"
                          role="tab"
                          id="report-tab-usage"
                          data-testid="report-tab-usage"
                          aria-selected={reportTab === "usage"}
                          className="nav-tab"
                          onClick={() => changeReportTab("usage")}
                          style={{
                            ...base.button,
                            ...(reportTab === "usage"
                              ? {
                                  background: "#e7efff",
                                  borderColor: "#a9c4f5",
                                }
                              : {}),
                          }}
                        >
                          Usage
                        </button>
                        <button
                          type="button"
                          role="tab"
                          id="report-tab-activity"
                          data-testid="report-tab-activity"
                          aria-selected={reportTab === "activity"}
                          className="nav-tab"
                          onClick={() => changeReportTab("activity")}
                          style={{
                            ...base.button,
                            ...(reportTab === "activity"
                              ? {
                                  background: "#e7efff",
                                  borderColor: "#a9c4f5",
                                }
                              : {}),
                          }}
                        >
                          Activity
                        </button>
                      </div>
                      <div role="tabpanel" style={{ marginTop: 20 }}>
                        <h3>
                          {reportTab === "usage"
                            ? "Usage overview"
                            : "Recent activity"}
                        </h3>
                        <p style={base.muted}>
                          {reportTab === "usage"
                            ? "Workspace usage metrics and trends."
                            : "Recent workspace events and activity."}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div style={base.card}>
                      <h2 style={{ marginTop: 0 }}>{routeTitle} overview</h2>
                      <p style={base.muted}>
                        This is the {routeTitle.toLowerCase()} section of your
                        workspace.
                      </p>
                      {path === "/projects" && (
                        <div
                          style={{ display: "flex", gap: 10, flexWrap: "wrap" }}
                        >
                          <button
                            type="button"
                            style={base.button}
                            onClick={() => navigate("/projects/active")}
                          >
                            Active projects
                          </button>
                          <button
                            type="button"
                            style={base.button}
                            onClick={() => navigate("/projects/archived")}
                          >
                            Archived projects
                          </button>
                        </div>
                      )}
                      {path === "/settings" && (
                        <div
                          style={{ display: "flex", gap: 10, flexWrap: "wrap" }}
                        >
                          <button
                            type="button"
                            style={base.button}
                            onClick={() => navigate("/settings/profile")}
                          >
                            Profile
                          </button>
                          <button
                            type="button"
                            style={base.button}
                            onClick={() => navigate("/settings/preferences")}
                          >
                            Preferences
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </section>
          </main>
        </div>
      </div>
    </div>
  );
}
