import { createContext, useCallback, useContext, useMemo, useState } from "react";

export const COMPARE_KEY = "shop:compare";
export const COMPARE_LIMIT = 4;

const CompareContext = createContext(null);

function readIds() {
  try {
    const ids = JSON.parse(localStorage.getItem(COMPARE_KEY) ?? "[]");
    return Array.isArray(ids) ? ids.map(Number).filter(Number.isFinite) : [];
  } catch {
    return [];
  }
}

export function CompareProvider({ children }) {
  const [ids, setIdsState] = useState(readIds);
  const [error, setError] = useState(null);

  const setIds = useCallback((next) => {
    if (next.length) localStorage.setItem(COMPARE_KEY, JSON.stringify(next));
    else localStorage.removeItem(COMPARE_KEY);
    setIdsState(next);
  }, []);

  const toggle = useCallback(
    (id) => {
      const current = readIds();
      if (current.includes(id)) {
        setIds(current.filter((x) => x !== id));
        setError(null);
      } else if (current.length >= COMPARE_LIMIT) {
        setError(`You can compare up to ${COMPARE_LIMIT} products. Remove one first.`);
      } else {
        setIds([...current, id]);
        setError(null);
      }
    },
    [setIds],
  );

  const remove = useCallback(
    (removed) => {
      setIds(readIds().filter((x) => !removed.includes(x)));
      setError(null);
    },
    [setIds],
  );

  const clear = useCallback(() => {
    setIds([]);
    setError(null);
  }, [setIds]);

  const value = useMemo(
    () => ({ ids, error, has: (id) => ids.includes(id), toggle, remove, clear }),
    [ids, error, toggle, remove, clear],
  );
  return <CompareContext.Provider value={value}>{children}</CompareContext.Provider>;
}

export function useCompare() {
  const ctx = useContext(CompareContext);
  if (!ctx) throw new Error("useCompare must be used inside <CompareProvider>");
  return ctx;
}
