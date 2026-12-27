import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { act, render, renderHook, screen, waitFor } from "@testing-library/react";
import { App } from "../src/App.jsx";
import { useCookie } from "../src/storage.js";
import {
  OWNER_COOKIE,
  THEME_COOKIE,
  addTodo,
  getCookie,
  resetBrowserStorage,
  setupUser,
} from "./storage-test-utils.js";

const ONE_DAY_SECONDS = 24 * 60 * 60;
const nativeCookie = Object.getOwnPropertyDescriptor(Document.prototype, "cookie");

/** Records every raw `document.cookie = "..."` write while still applying it. */
function captureCookieWrites() {
  const writes = [];
  Object.defineProperty(document, "cookie", {
    configurable: true,
    get() {
      return nativeCookie.get.call(document);
    },
    set(value) {
      writes.push(String(value));
      nativeCookie.set.call(document, value);
    },
  });
  return writes;
}

function parseCookieWrite(raw) {
  const [pair, ...attributeParts] = raw.split(";");
  const separator = pair.indexOf("=");
  const attributes = new Map();
  for (const part of attributeParts) {
    const [key, ...rest] = part.split("=");
    attributes.set(key.trim().toLowerCase(), rest.join("=").trim());
  }
  return {
    name: pair.slice(0, separator).trim(),
    value: pair.slice(separator + 1).trim(),
    attributes,
  };
}

function lastWriteFor(writes, name) {
  const matching = writes.map(parseCookieWrite).filter((write) => write.name === name);
  return matching.at(-1);
}

function lifetimeSeconds(write) {
  const { attributes } = write;
  if (attributes.has("max-age")) return Number(attributes.get("max-age"));
  if (attributes.has("expires")) {
    return (new Date(attributes.get("expires")).getTime() - Date.now()) / 1000;
  }
  return 0;
}

function rootTheme() {
  return screen.getByTestId("todo-app").getAttribute("data-theme");
}

describe("cookies: theme and owner preferences", () => {
  beforeEach(() => {
    resetBrowserStorage();
  });

  afterEach(() => {
    delete document.cookie;
    resetBrowserStorage();
  });

  it("defaults to the light theme with no cookie", () => {
    render(<App />);

    expect(rootTheme()).toBe("light");
  });

  it("hydrates the theme from the todo_theme cookie", () => {
    document.cookie = `${THEME_COOKIE}=dark; path=/`;

    render(<App />);

    expect(rootTheme()).toBe("dark");
  });

  it("falls back to light for an unknown theme value", () => {
    document.cookie = `${THEME_COOKIE}=purple; path=/`;

    render(<App />);

    expect(rootTheme()).toBe("light");
  });

  it("writes a site-wide, 365-day, SameSite=Lax cookie when toggling the theme", async () => {
    const user = setupUser();
    const writes = captureCookieWrites();
    render(<App />);

    await user.click(screen.getByTestId("theme-toggle"));

    expect(rootTheme()).toBe("dark");
    expect(getCookie(THEME_COOKIE)).toBe("dark");
    const write = lastWriteFor(writes, THEME_COOKIE);
    expect(write).toBeDefined();
    expect(write.attributes.get("path")).toBe("/");
    expect(write.attributes.get("samesite")?.toLowerCase()).toBe("lax");
    expect(lifetimeSeconds(write)).toBeGreaterThanOrEqual(364 * ONE_DAY_SECONDS);

    await user.click(screen.getByTestId("theme-toggle"));

    expect(rootTheme()).toBe("light");
    expect(getCookie(THEME_COOKIE)).toBe("light");
  });

  it("keeps the theme in the cookie, not web storage, across reloads and new tabs", async () => {
    const user = setupUser();
    const first = render(<App />);
    await user.click(screen.getByTestId("theme-toggle"));
    first.unmount();

    localStorage.clear();
    sessionStorage.clear();
    render(<App />);

    expect(rootTheme()).toBe("dark");
  });

  it("encodes the owner name so special characters round-trip", async () => {
    const user = setupUser();
    const name = "Ana María; =&";
    const first = render(<App />);

    await user.type(screen.getByTestId("owner-input"), `  ${name}  `);
    await user.click(screen.getByTestId("save-owner"));

    expect(screen.getByTestId("owner-heading")).toHaveTextContent(`${name}'s todos`);
    const raw = getCookie(OWNER_COOKIE);
    expect(raw).toBeDefined();
    expect(raw).not.toMatch(/[\s;,]/);
    expect(decodeURIComponent(raw)).toBe(name);

    first.unmount();
    render(<App />);

    expect(screen.getByTestId("owner-heading")).toHaveTextContent(`${name}'s todos`);
  });

  it("reads the exact cookie name when similarly named cookies exist", () => {
    document.cookie = "xtodo_owner=Mallory; path=/";
    document.cookie = "todo_owner_backup=Eve; path=/";
    document.cookie = "session=abc123; path=/";
    document.cookie = `${OWNER_COOKIE}=Bob%20Smith; path=/`;

    render(<App />);

    expect(screen.getByTestId("owner-heading")).toHaveTextContent("Bob Smith's todos");
  });

  it("shows My todos when no owner cookie is set, even if look-alike cookies exist", () => {
    document.cookie = "xtodo_owner=Mallory; path=/";
    document.cookie = "todo_owner_backup=Eve; path=/";

    render(<App />);

    expect(screen.getByTestId("owner-heading")).toHaveTextContent("My todos");
  });

  it("falls back to the default when the cookie value cannot be decoded", () => {
    document.cookie = `${OWNER_COOKIE}=%E0%A4%A; path=/`;

    render(<App />);

    expect(screen.getByTestId("owner-heading")).toHaveTextContent("My todos");
  });

  it("clear-owner deletes the cookie", async () => {
    const user = setupUser();
    document.cookie = `${OWNER_COOKIE}=Ana; path=/`;
    const first = render(<App />);
    expect(screen.getByTestId("owner-heading")).toHaveTextContent("Ana's todos");

    await user.click(screen.getByTestId("clear-owner"));

    expect(screen.getByTestId("owner-heading")).toHaveTextContent("My todos");
    expect(getCookie(OWNER_COOKIE)).toBeUndefined();

    first.unmount();
    render(<App />);
    expect(screen.getByTestId("owner-heading")).toHaveTextContent("My todos");
  });

  it("saving a blank name removes the owner cookie", async () => {
    const user = setupUser();
    document.cookie = `${OWNER_COOKIE}=Ana; path=/`;
    render(<App />);

    await user.type(screen.getByTestId("owner-input"), "   ");
    await user.click(screen.getByTestId("save-owner"));

    expect(screen.getByTestId("owner-heading")).toHaveTextContent("My todos");
    expect(getCookie(OWNER_COOKIE)).toBeUndefined();
  });

  it("never stores todos in cookies", async () => {
    const user = setupUser();
    render(<App />);

    await addTodo(user, "Secret plan");

    await waitFor(() => expect(screen.getAllByTestId("todo-item")).toHaveLength(1));
    expect(document.cookie).not.toContain("Secret");
  });

  describe("useCookie hook", () => {
    it("returns the default, writes an encoded value, and removes it", () => {
      const { result } = renderHook(() => useCookie("bench_flavor", "vanilla"));
      expect(result.current[0]).toBe("vanilla");

      act(() => result.current[1]("salted caramel & sea salt"));

      expect(result.current[0]).toBe("salted caramel & sea salt");
      expect(decodeURIComponent(getCookie("bench_flavor"))).toBe("salted caramel & sea salt");
      expect(getCookie("bench_flavor")).not.toMatch(/[\s;,]/);

      act(() => result.current[2]());

      expect(result.current[0]).toBe("vanilla");
      expect(getCookie("bench_flavor")).toBeUndefined();
    });

    it("does not leave the cookie behind under a different path", () => {
      const writes = captureCookieWrites();
      const { result } = renderHook(() => useCookie("bench_path", ""));

      act(() => result.current[1]("value"));
      act(() => result.current[2]());

      const removal = lastWriteFor(writes, "bench_path");
      expect(removal.attributes.get("path")).toBe("/");
      expect(getCookie("bench_path")).toBeUndefined();
    });
  });
});
