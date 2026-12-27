import { useState } from "react";

// TODO: persist to window.localStorage (JSON) and sync across tabs.
export function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(initialValue);
  void key;
  return [value, setValue, () => setValue(initialValue)];
}

// TODO: persist to window.sessionStorage (JSON).
export function useSessionStorage(key, initialValue) {
  const [value, setValue] = useState(initialValue);
  void key;
  return [value, setValue, () => setValue(initialValue)];
}

// TODO: read and write document.cookie.
export function useCookie(name, defaultValue) {
  const [value, setValue] = useState(defaultValue);
  void name;
  return [value, setValue, () => setValue(defaultValue)];
}
