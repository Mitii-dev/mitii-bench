import { useMemo, useSyncExternalStore } from "react";

const ROUTES = [
  { name: "login", pattern: /^\/login$/, keys: [] },
  { name: "products", pattern: /^\/products$/, keys: [] },
  { name: "product", pattern: /^\/products\/([^/]+)$/, keys: ["id"] },
  { name: "cart", pattern: /^\/cart$/, keys: [] },
];

export const DEFAULT_PATH = "/products";

export function currentPath() {
  const raw = window.location.hash.replace(/^#/, "").split("?")[0];
  return raw === "" || raw === "/" ? DEFAULT_PATH : raw;
}

export function matchRoute(path) {
  for (const route of ROUTES) {
    const match = route.pattern.exec(path);
    if (!match) continue;
    const params = Object.fromEntries(route.keys.map((key, i) => [key, decodeURIComponent(match[i + 1])]));
    return { name: route.name, path, params };
  }
  return { name: "not-found", path, params: {} };
}

function subscribe(onChange) {
  window.addEventListener("hashchange", onChange);
  window.addEventListener("popstate", onChange);
  return () => {
    window.removeEventListener("hashchange", onChange);
    window.removeEventListener("popstate", onChange);
  };
}

/** Current route: `{ name, path, params }`. Re-renders on hash changes. */
export function useRoute() {
  const path = useSyncExternalStore(subscribe, currentPath);
  return useMemo(() => matchRoute(path), [path]);
}

/** Go to a hash route, e.g. `navigate("/products/3")`. */
export function navigate(path, { replace = false } = {}) {
  const target = `#${path}`;
  if (window.location.hash === target) return;
  if (replace) window.history.replaceState(null, "", target);
  else window.history.pushState(null, "", target);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}
