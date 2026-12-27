import { beforeEach, expect, vi } from "vitest";
import { createElement } from "react";
import { configure, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DEMO_USER, fixtures, setupDummyJson } from "./dummyjson.js";

configure({ asyncUtilTimeout: 3000 });

export const AUTH_KEY = "shop:auth";
export const CART_KEY = "shop:cart";
export const commentsKey = (productId) => `shop:comments:${productId}`;

/** MSW + a clean browser (storage, URL) before every test. */
export function setupShopTest() {
  const api = setupDummyJson();
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    window.history.replaceState(null, "", "/");
  });
  return api;
}

export function seedSession({
  accessToken = fixtures.login.accessToken,
  refreshToken = fixtures.login.refreshToken,
} = {}) {
  localStorage.setItem(AUTH_KEY, JSON.stringify({ accessToken, refreshToken }));
}

/** Stored session for the second demo account (averyp, role "user"). */
export const SECOND_SESSION = {
  accessToken: fixtures.secondLogin.accessToken,
  refreshToken: fixtures.secondLogin.refreshToken,
};

/** Query of the current hash route, e.g. `#/products?sort=price-asc` -> URLSearchParams. */
export function hashQuery() {
  const hash = window.location.hash;
  const i = hash.indexOf("?");
  return new URLSearchParams(i === -1 ? "" : hash.slice(i + 1));
}

export function readJson(key) {
  const raw = localStorage.getItem(key);
  return raw === null ? null : JSON.parse(raw);
}

export const currentHash = () => window.location.hash;

/**
 * Like a page load: fresh app modules, URL at `#${path}`, optional stored session.
 * Returns the user-event instance plus the freshly imported modules.
 */
export async function renderApp({ path = "/products", session = false } = {}) {
  if (session) seedSession(session === true ? {} : session);
  window.history.replaceState(null, "", `/#${path}`);
  vi.resetModules();
  const { App } = await import("../../src/App.jsx");
  const user = userEvent.setup();
  const utils = render(createElement(App));
  return { user, ...utils };
}

export async function waitForUser(name = fixtures.me.firstName) {
  await waitFor(() => expect(screen.getByTestId("user-menu")).toHaveTextContent(name));
}

export async function loginViaForm(user, { username = DEMO_USER.username, password = DEMO_USER.password } = {}) {
  await user.clear(screen.getByTestId("login-username"));
  await user.type(screen.getByTestId("login-username"), username);
  await user.clear(screen.getByTestId("login-password"));
  await user.type(screen.getByTestId("login-password"), password);
  await user.click(screen.getByTestId("login-submit"));
}
