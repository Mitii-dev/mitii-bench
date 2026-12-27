import { describe, expect, it } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import { fixtures } from "./support/dummyjson.js";
import {
  AUTH_KEY,
  currentHash,
  loginViaForm,
  readJson,
  renderApp,
  setupShopTest,
  waitForUser,
} from "./support/app.js";

const api = setupShopTest();

describe("step 01: login with fetch", () => {
  it("logs in with the demo account through fetch and stores the tokens", async () => {
    const { user } = await renderApp({ path: "/login" });
    await loginViaForm(user);

    await waitForUser("Emily");
    await waitFor(() => expect(currentHash()).toBe("#/products"));

    const request = api.lastRequest("POST", "/auth/login");
    expect(request.contentType).toContain("application/json");
    expect(request.body).toMatchObject({ username: "emilys", password: "emilyspass" });
    expect(api.fetchCalls("/auth/login")).toHaveLength(1);

    const stored = readJson(AUTH_KEY);
    expect(stored.accessToken).toBe(fixtures.login.accessToken);
    expect(stored.refreshToken).toBe(fixtures.login.refreshToken);
    expect(screen.queryByTestId("login-link")).not.toBeInTheDocument();
  });

  it("disables the submit button while the login request is pending", async () => {
    const release = api.hold("POST", "/auth/login");
    const { user } = await renderApp({ path: "/login" });
    await loginViaForm(user);

    await waitFor(() => expect(screen.getByTestId("login-submit")).toBeDisabled());
    expect(readJson(AUTH_KEY)).toBeNull();

    release();
    await waitForUser("Emily");
  });

  it("shows the API message for wrong credentials and stores nothing", async () => {
    const { user } = await renderApp({ path: "/login" });
    await loginViaForm(user, { password: "wrong-password" });

    await waitFor(() => expect(screen.getByTestId("login-error")).toHaveTextContent("Invalid credentials"));
    expect(readJson(AUTH_KEY)).toBeNull();
    expect(currentHash()).toBe("#/login");
    expect(screen.getByTestId("login-submit")).toBeEnabled();
    expect(within(screen.getByTestId("user-menu")).queryByText(/Emily/)).not.toBeInTheDocument();
  });

  it("clears the error after a later successful login", async () => {
    const { user } = await renderApp({ path: "/login" });
    await loginViaForm(user, { password: "nope" });
    await screen.findByTestId("login-error");

    await loginViaForm(user);
    await waitForUser("Emily");
    expect(screen.queryByTestId("login-error")).not.toBeInTheDocument();
  });

  it("shows the server message when login fails with a 500", async () => {
    api.fail("POST", "/auth/login", 500, { message: "Service temporarily unavailable" });
    const { user } = await renderApp({ path: "/login" });
    await loginViaForm(user);

    await waitFor(() =>
      expect(screen.getByTestId("login-error")).toHaveTextContent("Service temporarily unavailable"),
    );
    expect(readJson(AUTH_KEY)).toBeNull();
  });

  it("shows an error and re-enables the form on a network failure", async () => {
    api.networkError("POST", "/auth/login");
    const { user } = await renderApp({ path: "/login" });
    await loginViaForm(user);

    const error = await screen.findByTestId("login-error");
    expect(error.textContent.trim()).not.toBe("");
    expect(screen.getByTestId("login-submit")).toBeEnabled();
    expect(readJson(AUTH_KEY)).toBeNull();
  });

  it("restores a stored session with GET /auth/me on load", async () => {
    await renderApp({ path: "/cart", session: true });

    await waitForUser("Emily");
    const me = api.lastRequest("GET", "/auth/me");
    expect(me.authorization).toBe(`Bearer ${fixtures.login.accessToken}`);
    expect(currentHash()).toBe("#/cart");
    expect(screen.getByTestId("cart-page")).toBeInTheDocument();
  });

  it("does not redirect a protected page while the session is still being restored", async () => {
    const release = api.hold("GET", "/auth/me");
    await renderApp({ path: "/cart", session: true });

    await waitFor(() => expect(api.requestsTo("GET", "/auth/me")).toHaveLength(1));
    expect(currentHash()).toBe("#/cart");

    release();
    await waitForUser("Emily");
    expect(currentHash()).toBe("#/cart");
  });

  it("treats a 401 from /auth/me as logged out and clears storage", async () => {
    await renderApp({ path: "/cart", session: { accessToken: "expired-token", refreshToken: "expired-refresh" } });

    await waitFor(() => expect(currentHash()).toBe("#/login"));
    expect(readJson(AUTH_KEY)).toBeNull();
    expect(screen.getByTestId("login-link")).toBeInTheDocument();
    expect(api.requestsTo("GET", "/auth/me").length).toBeGreaterThan(0);
  });

  it("redirects protected routes to #/login when nobody is logged in", async () => {
    await renderApp({ path: "/cart" });
    await waitFor(() => expect(currentHash()).toBe("#/login"));
    expect(screen.getByTestId("login-page")).toBeInTheDocument();
    expect(api.requestsTo("GET", "/auth/me")).toHaveLength(0);
  });

  it("keeps public pages public", async () => {
    await renderApp({ path: "/products" });
    expect(await screen.findByTestId("products-page")).toBeInTheDocument();
    expect(currentHash()).toBe("#/products");
    expect(screen.getByTestId("login-link")).toBeInTheDocument();
  });

  it("logs out: clears storage, shows the login link and protects routes again", async () => {
    const { user } = await renderApp({ path: "/products", session: true });
    await waitForUser("Emily");

    await user.click(screen.getByTestId("logout-button"));

    await waitFor(() => expect(currentHash()).toBe("#/login"));
    expect(readJson(AUTH_KEY)).toBeNull();
    expect(screen.getByTestId("login-link")).toBeInTheDocument();
    expect(within(screen.getByTestId("user-menu")).queryByText(/Emily/)).not.toBeInTheDocument();

    window.location.hash = "#/cart";
    await waitFor(() => expect(currentHash()).toBe("#/login"));
  });

  it("keeps the session after a reload", async () => {
    const { user, unmount } = await renderApp({ path: "/login" });
    await loginViaForm(user);
    await waitForUser("Emily");
    unmount();

    await renderApp({ path: "/cart" });
    await waitForUser("Emily");
    expect(currentHash()).toBe("#/cart");
  });
});
