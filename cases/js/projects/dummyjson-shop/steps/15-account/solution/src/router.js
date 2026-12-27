import { useMemo, useSyncExternalStore } from "react";

const ROUTES = [
  { name: "login", pattern: /^\/login$/, keys: [] },
  { name: "products", pattern: /^\/products$/, keys: [] },
  { name: "product", pattern: /^\/products\/([^/]+)$/, keys: ["id"] },
  { name: "cart", pattern: /^\/cart$/, keys: [] },
  { name: "wishlist", pattern: /^\/wishlist$/, keys: [] },
  { name: "compare", pattern: /^\/compare$/, keys: [] },
  { name: "checkout", pattern: /^\/checkout$/, keys: [] },
  { name: "order-confirmation", pattern: /^\/order-confirmation\/([^/]+)$/, keys: ["id"] },
  { name: "orders", pattern: /^\/orders$/, keys: [] },
  { name: "order", pattern: /^\/orders\/([^/]+)$/, keys: ["id"] },
  { name: "admin-products", pattern: /^\/admin\/products$/, keys: [] },
  { name: "account", pattern: /^\/account$/, keys: [] },
];

export const DEFAULT_PATH = "/products";

function parseHash(hash) {
  const raw = hash.replace(/^#/, "");
  const i = raw.indexOf("?");
  const pathPart = i === -1 ? raw : raw.slice(0, i);
  return {
    path: pathPart === "" || pathPart === "/" ? DEFAULT_PATH : pathPart,
    search: i === -1 ? "" : raw.slice(i + 1),
  };
}

export function currentPath() {
  return parseHash(window.location.hash).path;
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

const readHash = () => window.location.hash;

/** Current route: `{ name, path, params, query }` (`query` is URLSearchParams). */
export function useRoute() {
  const hash = useSyncExternalStore(subscribe, readHash);
  return useMemo(() => {
    const { path, search } = parseHash(hash);
    return { ...matchRoute(path), query: new URLSearchParams(search) };
  }, [hash]);
}

/** `withQuery("/products", { q: "x", page: null })` -> `/products?q=x` (empty values dropped). */
export function withQuery(path, params) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== null && value !== undefined && value !== "") search.set(key, String(value));
  }
  const qs = search.toString();
  return qs ? `${path}?${qs}` : path;
}

/** Go to a hash route, e.g. `navigate("/products/3")`. */
export function navigate(path, { replace = false } = {}) {
  const target = `#${path}`;
  if (window.location.hash === target) return;
  if (replace) window.history.replaceState(null, "", target);
  else window.history.pushState(null, "", target);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}
