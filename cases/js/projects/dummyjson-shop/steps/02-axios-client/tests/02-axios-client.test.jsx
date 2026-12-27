import { describe, expect, it, vi } from "vitest";
import { act, screen, waitFor } from "@testing-library/react";
import { API, fixtures } from "./support/dummyjson.js";
import {
  AUTH_KEY,
  currentHash,
  readJson,
  renderApp,
  seedSession,
  setupShopTest,
  waitForUser,
} from "./support/app.js";

const api = setupShopTest();

async function freshClient() {
  vi.resetModules();
  const mod = await import("../src/api/client.js");
  return mod.default;
}

describe("step 02: shared axios client", () => {
  it("exports an axios instance bound to API_BASE_URL", async () => {
    const client = await freshClient();
    expect(typeof client.get).toBe("function");
    expect(typeof client.interceptors?.request?.use).toBe("function");
    expect(client.defaults.baseURL).toBe(API);
  });

  it("adds the bearer token from shop:auth to every request", async () => {
    const client = await freshClient();
    seedSession({ accessToken: "token-a" });
    await client.get("/products/1");
    expect(api.lastRequest("GET", "/products/1").authorization).toBe("Bearer token-a");
  });

  it("reads the token at request time, not when the module loads", async () => {
    const client = await freshClient();
    seedSession({ accessToken: "token-a" });
    await client.get("/products/1");
    seedSession({ accessToken: "token-b" });
    await client.get("/products/2");
    expect(api.lastRequest("GET", "/products/1").authorization).toBe("Bearer token-a");
    expect(api.lastRequest("GET", "/products/2").authorization).toBe("Bearer token-b");
  });

  it("sends no Authorization header when logged out", async () => {
    const client = await freshClient();
    await client.get("/products/1");
    expect(api.lastRequest("GET", "/products/1").authorization).toBeNull();
  });

  it("goes through XHR, not fetch", async () => {
    const client = await freshClient();
    await client.get("/products/1");
    expect(api.requestsTo("GET", "/products/1")).toHaveLength(1);
    expect(api.fetchCalls("/products/1")).toHaveLength(0);
  });

  it("clears shop:auth and rejects when any response is 401", async () => {
    const client = await freshClient();
    seedSession();
    api.fail("GET", "/products/1", 401, { message: "Invalid/Expired Token!" });
    await expect(client.get("/products/1")).rejects.toBeTruthy();
    expect(readJson(AUTH_KEY)).toBeNull();
  });

  it("keeps the session on other errors", async () => {
    const client = await freshClient();
    seedSession();
    api.fail("GET", "/products/1", 500);
    await expect(client.get("/products/1")).rejects.toBeTruthy();
    expect(readJson(AUTH_KEY)).not.toBeNull();
  });

  it("restores the session through the axios client", async () => {
    await renderApp({ path: "/products", session: true });
    await waitForUser("Emily");
    expect(api.lastRequest("GET", "/auth/me").authorization).toBe(`Bearer ${fixtures.login.accessToken}`);
    expect(api.fetchCalls("/auth/me")).toHaveLength(0);
  });

  it("logs the UI out when a later request gets a 401", async () => {
    await renderApp({ path: "/cart", session: true });
    await waitForUser("Emily");
    const { default: client } = await import("../src/api/client.js");

    api.fail("GET", "/products/1", 401, { message: "Invalid/Expired Token!" });
    await act(async () => {
      await client.get("/products/1").catch(() => {});
    });

    await waitFor(() => expect(screen.getByTestId("login-link")).toBeInTheDocument());
    expect(screen.queryByTestId("logout-button")).not.toBeInTheDocument();
    expect(readJson(AUTH_KEY)).toBeNull();
    await waitFor(() => expect(currentHash()).toBe("#/login"));
  });

  it("still logs in with fetch", async () => {
    const { user } = await renderApp({ path: "/login" });
    await user.type(screen.getByTestId("login-username"), "emilys");
    await user.type(screen.getByTestId("login-password"), "emilyspass");
    await user.click(screen.getByTestId("login-submit"));
    await waitForUser("Emily");
    expect(api.fetchCalls("/auth/login")).toHaveLength(1);
  });
});
