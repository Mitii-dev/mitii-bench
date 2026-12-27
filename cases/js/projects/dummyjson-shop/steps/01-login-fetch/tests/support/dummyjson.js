// Offline DummyJSON (https://dummyjson.com) for the hidden tests.
// Mirrors the live API's responses and quirks, including the fact that writes
// are never persisted: GET /carts/user/:id always returns the original cart and
// PUT /carts/:id { merge: true } merges into that original cart.
import { afterAll, afterEach, beforeAll, beforeEach, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import categories from "../fixtures/categories.json";
import categoryList from "../fixtures/category-list.json";
import login from "../fixtures/auth-login.json";
import secondLogin from "../fixtures/auth-login-averyp.json";
import me from "../fixtures/auth-me.json";
import secondMe from "../fixtures/auth-me-averyp.json";
import products from "../fixtures/products.json";
import users from "../fixtures/users.json";

export const API = "https://dummyjson.com";
/** Demo admin (role "admin", id 1). */
export const DEMO_USER = { username: "emilys", password: "emilyspass" };
/** Second demo account (role "user", id 16). */
export const SECOND_USER = { username: "averyp", password: "averyppass" };
export const fixtures = { login, me, secondLogin, secondMe, products, categories, categoryList, users };

const ACCOUNTS = [
  { ...DEMO_USER, login, me },
  { ...SECOND_USER, login: secondLogin, me: secondMe },
];
/** Fields of GET /users/:id that must never be shown or stored. */
export const SENSITIVE_USER_FIELDS = ["password", "bank", "ssn", "ein", "crypto", "ip", "macAddress", "userAgent"];
export const STARTING_CART_LINES = [
  { id: 1, quantity: 2 },
  { id: 6, quantity: 1 },
  { id: 16, quantity: 3 },
];
export const STARTING_CART_ID = 7;

const round2 = (n) => Math.round(n * 100) / 100;

export function productById(id) {
  return products.find((p) => p.id === Number(id)) ?? null;
}

/** Cart exactly as DummyJSON returns it for the given lines. */
export function buildCart({ id, userId, lines }) {
  const cartProducts = lines.map(({ id: productId, quantity }) => {
    const p = productById(productId);
    const qty = Number(quantity);
    const total = round2(p.price * qty);
    const discounted = Math.round(total * (1 - p.discountPercentage / 100));
    return {
      id: p.id,
      title: p.title,
      price: p.price,
      quantity: qty,
      total,
      discountPercentage: p.discountPercentage,
      discountedPrice: discounted,
      discountedTotal: discounted,
      thumbnail: p.thumbnail,
    };
  });
  return {
    id,
    products: cartProducts,
    total: round2(cartProducts.reduce((sum, p) => sum + p.total, 0)),
    discountedTotal: round2(cartProducts.reduce((sum, p) => sum + p.discountedTotal, 0)),
    userId,
    totalProducts: cartProducts.length,
    totalQuantity: cartProducts.reduce((sum, p) => sum + p.quantity, 0),
  };
}

/** `sortBy` / `order` (default asc), as supported by /products, /search and /category. */
function sorted(list, url) {
  const key = url.searchParams.get("sortBy");
  if (!key) return list;
  const dir = url.searchParams.get("order") === "desc" ? -1 : 1;
  return [...list].sort((a, b) => {
    const x = a[key];
    const y = b[key];
    if (typeof x === "string" || typeof y === "string") return String(x ?? "").localeCompare(String(y ?? "")) * dir;
    return ((x ?? 0) - (y ?? 0)) * dir;
  });
}

function page(unsorted, url) {
  const list = sorted(unsorted, url);
  const limitParam = url.searchParams.get("limit");
  const limit = limitParam === null ? 30 : Number(limitParam);
  const skip = Number(url.searchParams.get("skip") ?? 0);
  const slice = limit === 0 ? list.slice(skip) : list.slice(skip, skip + limit);
  return { products: slice, total: list.length, skip, limit: slice.length };
}

const json = (body, status = 200) => HttpResponse.json(body, { status });
const notFound = (message) => json({ message }, 404);

function pathRegex(path) {
  if (path instanceof RegExp) return path;
  return new RegExp(`^${path.replace(/:[A-Za-z]+/g, "[^/]+")}$`);
}

/**
 * Starts MSW for the test file and resets state between tests.
 * Returns helpers to inspect requests and inject failures.
 */
export function setupDummyJson() {
  const requests = [];
  const responses = [];
  const state = { carts: new Map(), createdCarts: new Map(), nextCartId: 51, nextCommentId: 341 };
  let fetchSpy = null;

  function resetState() {
    requests.length = 0;
    responses.length = 0;
    state.carts = new Map([
      [1, buildCart({ id: STARTING_CART_ID, userId: 1, lines: STARTING_CART_LINES })],
    ]);
    state.createdCarts = new Map();
    state.nextCartId = 51;
    state.nextCommentId = 341;
  }

  const recorded = new WeakMap();

  async function record(request, params) {
    if (recorded.has(request)) return recorded.get(request);
    const url = new URL(request.url);
    let body = null;
    if (!["GET", "HEAD"].includes(request.method)) {
      const text = await request.clone().text();
      try {
        body = text ? JSON.parse(text) : null;
      } catch {
        body = text;
      }
    }
    const entry = {
      method: request.method,
      path: url.pathname,
      query: Object.fromEntries(url.searchParams),
      authorization: request.headers.get("authorization"),
      contentType: request.headers.get("content-type"),
      body,
      params,
    };
    requests.push(entry);
    const ctx = { url, body, entry };
    recorded.set(request, ctx);
    return ctx;
  }

  function route(method, path, resolver) {
    return http[method](`${API}${path}`, async ({ request, params }) => {
      const ctx = await record(request, params);
      const response = await resolver({ request, params, ...ctx });
      const clone = response.clone();
      clone
        .json()
        .then((data) => responses.push({ method: request.method, path: ctx.url.pathname, status: response.status, data }))
        .catch(() => {});
      return response;
    });
  }

  function cartForUpdate(id) {
    for (const cart of state.carts.values()) if (cart.id === id) return cart;
    return state.createdCarts.get(id) ?? null;
  }

  function validLines(raw) {
    if (!Array.isArray(raw)) return { error: "Products are required" };
    for (const line of raw) {
      if (!productById(line?.id)) return { error: `Product with id '${line?.id}' not found` };
    }
    return { lines: raw.map((l) => ({ id: Number(l.id), quantity: Number(l.quantity ?? 1) })) };
  }

  const handlers = [
    route("post", "/auth/login", ({ request, body }) => {
      const isJson = (request.headers.get("content-type") ?? "").includes("application/json");
      const { username, password } = isJson && body && typeof body === "object" ? body : {};
      if (!username || !password) return json({ message: "Username and password required" }, 400);
      const account = ACCOUNTS.find((a) => a.username === username && a.password === password);
      if (!account) return json({ message: "Invalid credentials" }, 400);
      return json(account.login);
    }),
    route("get", "/auth/me", ({ request }) => {
      const header = request.headers.get("authorization");
      if (!header) return json({ message: "Access Token is required" }, 401);
      const account = ACCOUNTS.find((a) => header === `Bearer ${a.login.accessToken}`);
      if (!account) return json({ message: "Invalid/Expired Token!" }, 401);
      return json(account.me);
    }),
    route("post", "/auth/refresh", ({ body }) => {
      const account = ACCOUNTS.find((a) => body?.refreshToken === a.login.refreshToken);
      if (!account) return json({ message: "Invalid refresh token" }, 401);
      return json({ accessToken: account.login.accessToken, refreshToken: account.login.refreshToken });
    }),
    route("get", "/products/search", ({ url }) => {
      const q = (url.searchParams.get("q") ?? "").trim().toLowerCase();
      const hits = products.filter((p) =>
        [p.title, p.description, p.category, p.brand ?? ""].some((v) => v.toLowerCase().includes(q)),
      );
      return json(page(hits, url));
    }),
    route("get", "/products/categories", () => json(categories)),
    route("get", "/products/category-list", () => json(categoryList)),
    route("get", "/products/category/:slug", ({ url, params }) =>
      json(page(products.filter((p) => p.category === params.slug), url)),
    ),
    route("get", "/products/:id", ({ params }) => {
      const product = productById(params.id);
      return product ? json(product) : notFound(`Product with id '${params.id}' not found`);
    }),
    route("get", "/products", ({ url }) => json(page(products, url))),
    // Simulated writes: the live API answers like this but never saves anything.
    route("post", "/products/add", ({ body }) => {
      if (!body || typeof body !== "object") return json({ message: "Invalid product" }, 400);
      return json({ id: 195, ...body }, 201);
    }),
    ...["put", "patch"].map((method) =>
      route(method, "/products/:id", ({ params, body }) => {
        const product = productById(params.id);
        if (!product) return notFound(`Product with id '${params.id}' not found`);
        return json({ ...product, ...(body ?? {}), id: product.id });
      }),
    ),
    route("delete", "/products/:id", ({ params }) => {
      const product = productById(params.id);
      if (!product) return notFound(`Product with id '${params.id}' not found`);
      return json({ ...product, isDeleted: true, deletedOn: new Date().toISOString() });
    }),
    route("get", "/users/search", ({ url }) => {
      const q = (url.searchParams.get("q") ?? "").toLowerCase();
      const hits = users.filter((u) => [u.firstName, u.lastName, u.username, u.email].some((v) => v.toLowerCase().includes(q)));
      return json({ users: hits, total: hits.length, skip: 0, limit: hits.length });
    }),
    route("get", "/users/:id", ({ params }) => {
      const user = users.find((u) => u.id === Number(params.id));
      return user ? json(user) : notFound(`User with id '${params.id}' not found`);
    }),
    ...["put", "patch"].map((method) =>
      route(method, "/users/:id", ({ params, body }) => {
        const user = users.find((u) => u.id === Number(params.id));
        if (!user) return notFound(`User with id '${params.id}' not found`);
        return json({ ...user, ...(body ?? {}), id: user.id });
      }),
    ),
    route("get", "/users", () => json({ users, total: users.length, skip: 0, limit: users.length })),
    route("delete", "/carts/:id", ({ params }) => {
      const cart = cartForUpdate(Number(params.id));
      if (!cart) return notFound(`Cart with id '${params.id}' not found`);
      return json({ ...cart, isDeleted: true, deletedOn: new Date().toISOString() });
    }),
    route("get", "/carts/user/:userId", ({ params }) => {
      const userId = Number(params.userId);
      if (!Number.isInteger(userId) || userId < 1 || userId > 208) {
        return notFound(`User with id '${params.userId}' not found`);
      }
      const cart = state.carts.get(userId);
      const carts = cart ? [cart] : [];
      return json({ carts, total: carts.length, skip: 0, limit: carts.length });
    }),
    route("post", "/carts/add", ({ body }) => {
      if (!body?.userId) return json({ message: "User id is required" }, 400);
      const { lines, error } = validLines(body.products);
      if (error) return json({ message: error }, error.startsWith("Product") ? 404 : 400);
      const cart = buildCart({ id: state.nextCartId++, userId: Number(body.userId), lines });
      state.createdCarts.set(cart.id, cart);
      return json(cart, 201);
    }),
    ...["put", "patch"].map((method) =>
      route(method, "/carts/:id", ({ params, body }) => {
        const id = Number(params.id);
        const base = cartForUpdate(id);
        if (!base) return notFound(`Cart with id '${params.id}' not found`);
        const { lines, error } = validLines(body?.products);
        if (error) return json({ message: error }, error.startsWith("Product") ? 404 : 400);
        let next = lines;
        if (body?.merge === true) {
          const merged = base.products.map((p) => ({ id: p.id, quantity: p.quantity }));
          for (const line of lines) {
            const existing = merged.find((m) => m.id === line.id);
            if (existing) existing.quantity = line.quantity;
            else merged.push(line);
          }
          next = merged;
        }
        return json(buildCart({ id, userId: base.userId, lines: next }));
      }),
    ),
    route("post", "/comments/add", ({ body }) => {
      if (!body || typeof body.body !== "string" || !body.body.trim()) {
        return json({ message: "Invalid comment body" }, 400);
      }
      if (!body.postId) return json({ message: "Post id is required" }, 400);
      if (!body.userId) return json({ message: "User id is required" }, 400);
      const userId = Number(body.userId);
      const account = ACCOUNTS.find((a) => a.me.id === userId)?.me;
      const user = account
        ? { id: account.id, username: account.username, fullName: `${account.firstName} ${account.lastName}` }
        : { id: userId, username: `user${userId}`, fullName: `User ${userId}` };
      return json({ id: state.nextCommentId++, body: body.body, postId: Number(body.postId), user }, 201);
    }),
    http.all(`${API}/*`, async ({ request }) => {
      await record(request, {});
      return notFound("Not found");
    }),
  ];

  const server = setupServer(...handlers);

  beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
  beforeEach(() => {
    resetState();
    fetchSpy = vi.spyOn(globalThis, "fetch");
  });
  afterEach(() => {
    server.resetHandlers();
    fetchSpy?.mockRestore();
    fetchSpy = null;
  });
  afterAll(() => server.close());

  const api = {
    server,
    requests,
    state,
    /** Requests matching method + path (`/carts/:id` style or RegExp). */
    requestsTo(method, path) {
      const re = pathRegex(path);
      return requests.filter((r) => r.method === method.toUpperCase() && re.test(r.path));
    },
    lastRequest(method, path) {
      return api.requestsTo(method, path).at(-1) ?? null;
    },
    lastResponse(method, path) {
      const re = pathRegex(path);
      return responses.filter((r) => r.method === method.toUpperCase() && re.test(r.path)).at(-1) ?? null;
    },
    /** URLs passed to window.fetch whose path matches. */
    fetchCalls(path) {
      const re = pathRegex(path);
      return (fetchSpy?.mock.calls ?? [])
        .map(([input]) => new URL(typeof input === "string" ? input : (input.url ?? String(input)), window.location.href))
        .filter((u) => re.test(u.pathname));
    },
    /** Next matching request answers `status` with `{ message }` (or `body`). */
    fail(method, path, status = 500, body = { message: "Internal Server Error" }, { once = true } = {}) {
      server.use(
        http[method.toLowerCase()](
          `${API}${path}`,
          async ({ request, params }) => {
            await record(request, params);
            return json(body, status);
          },
          { once },
        ),
      );
    },
    networkError(method, path, { once = true } = {}) {
      server.use(
        http[method.toLowerCase()](
          `${API}${path}`,
          async ({ request, params }) => {
            await record(request, params);
            return HttpResponse.error();
          },
          { once },
        ),
      );
    },
    /** Hold the next matching request until the returned release() is called. */
    hold(method, path) {
      let release;
      const gate = new Promise((resolve) => {
        release = resolve;
      });
      server.use(
        http[method.toLowerCase()](
          `${API}${path}`,
          async ({ request, params }) => {
            await record(request, params);
            await gate;
          },
          { once: true },
        ),
      );
      return () => release();
    },
    setCart(userId, lines) {
      if (lines === null) state.carts.delete(userId);
      else state.carts.set(userId, buildCart({ id: STARTING_CART_ID, userId, lines }));
    },
  };
  return api;
}
