import { useCallback, useEffect, useRef, useState } from "react";

const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

function getStorageArea(name) {
  try {
    return window[name] ?? null;
  } catch {
    return null;
  }
}

function parseJson(raw, fallback) {
  if (raw === null || raw === undefined) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function readStorage(areaName, key, fallback) {
  const area = getStorageArea(areaName);
  if (!area) return fallback;
  try {
    return parseJson(area.getItem(key), fallback);
  } catch {
    return fallback;
  }
}

function useWebStorage(areaName, key, initialValue, { syncAcrossTabs }) {
  const initialRef = useRef(initialValue);
  const [value, setValue] = useState(() => readStorage(areaName, key, initialValue));
  const valueRef = useRef(value);

  const set = useCallback(
    (next) => {
      const resolved = typeof next === "function" ? next(valueRef.current) : next;
      valueRef.current = resolved;
      setValue(resolved);
      try {
        getStorageArea(areaName)?.setItem(key, JSON.stringify(resolved));
      } catch {
        // Quota exceeded or storage blocked: keep the in-memory value.
      }
    },
    [areaName, key],
  );

  const remove = useCallback(() => {
    valueRef.current = initialRef.current;
    setValue(initialRef.current);
    try {
      getStorageArea(areaName)?.removeItem(key);
    } catch {
      // Storage blocked: in-memory reset still applies.
    }
  }, [areaName, key]);

  useEffect(() => {
    if (!syncAcrossTabs) return undefined;

    function handleStorage(event) {
      const area = getStorageArea(areaName);
      if (!area || event.storageArea !== area) return;
      if (event.key !== null && event.key !== key) return;
      const next =
        event.key === null ? initialRef.current : parseJson(event.newValue, initialRef.current);
      valueRef.current = next;
      setValue(next);
    }

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [areaName, key, syncAcrossTabs]);

  return [value, set, remove];
}

export function useLocalStorage(key, initialValue) {
  return useWebStorage("localStorage", key, initialValue, { syncAcrossTabs: true });
}

export function useSessionStorage(key, initialValue) {
  return useWebStorage("sessionStorage", key, initialValue, { syncAcrossTabs: false });
}

function readCookie(name) {
  try {
    for (const part of document.cookie.split(";")) {
      const separator = part.indexOf("=");
      if (separator === -1) continue;
      if (part.slice(0, separator).trim() !== name) continue;
      return decodeURIComponent(part.slice(separator + 1).trim());
    }
  } catch {
    // Malformed percent-encoding or cookies disabled.
  }
  return undefined;
}

function writeCookie(name, encodedValue, maxAge) {
  try {
    document.cookie = `${name}=${encodedValue}; path=/; max-age=${maxAge}; samesite=lax`;
  } catch {
    // Cookies disabled.
  }
}

export function useCookie(name, defaultValue) {
  const defaultRef = useRef(defaultValue);
  const [value, setValue] = useState(() => readCookie(name) ?? defaultValue);

  const set = useCallback(
    (next) => {
      const text = String(next);
      writeCookie(name, encodeURIComponent(text), COOKIE_MAX_AGE_SECONDS);
      setValue(text);
    },
    [name],
  );

  const remove = useCallback(() => {
    writeCookie(name, "", 0);
    setValue(defaultRef.current);
  }, [name]);

  return [value, set, remove];
}
