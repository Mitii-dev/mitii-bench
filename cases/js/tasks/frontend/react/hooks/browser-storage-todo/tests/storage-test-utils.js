import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

export const TODOS_KEY = "todo-app:todos";
export const DRAFT_KEY = "todo-app:draft";
export const FILTER_KEY = "todo-app:filter";
export const THEME_COOKIE = "todo_theme";
export const OWNER_COOKIE = "todo_owner";

export function clearCookies() {
  for (const part of document.cookie.split(";")) {
    const name = part.split("=")[0].trim();
    if (name) document.cookie = `${name}=; path=/; max-age=0`;
  }
}

export function resetBrowserStorage() {
  localStorage.clear();
  sessionStorage.clear();
  clearCookies();
}

/** Raw (still encoded) value of the cookie named exactly `name`, or undefined. */
export function getCookie(name) {
  for (const part of document.cookie.split(";")) {
    const separator = part.indexOf("=");
    if (separator === -1) continue;
    if (part.slice(0, separator).trim() === name) return part.slice(separator + 1).trim();
  }
  return undefined;
}

export function readJson(storage, key) {
  const raw = storage.getItem(key);
  return raw === null ? null : JSON.parse(raw);
}

export function storageValues(storage) {
  const values = [];
  for (let index = 0; index < storage.length; index += 1) {
    values.push(storage.getItem(storage.key(index)));
  }
  return values;
}

export function seedTodos(todos) {
  localStorage.setItem(TODOS_KEY, JSON.stringify(todos));
}

export function todoTitles() {
  return screen.queryAllByTestId("todo-title").map((node) => node.textContent.trim());
}

export function archiveTitles() {
  return screen.queryAllByTestId("archive-title").map((node) => node.textContent.trim());
}

export async function addTodo(user, title) {
  await user.type(screen.getByTestId("new-todo"), title);
  await user.click(screen.getByTestId("add-todo"));
}

export function setupUser() {
  return userEvent.setup();
}
