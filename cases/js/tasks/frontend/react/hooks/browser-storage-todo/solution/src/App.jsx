import { useEffect, useRef, useState } from "react";
import { useCookie, useLocalStorage, useSessionStorage } from "./storage.js";
import { archiveTodos, deleteArchived, loadArchive, openArchiveDb } from "./archiveDb.js";
import "./App.css";

const FILTERS = ["all", "active", "completed"];

let fallbackIdCounter = 0;

function createId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  fallbackIdCounter += 1;
  return `todo-${Date.now()}-${fallbackIdCounter}`;
}

function isTodo(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    typeof value.id === "string" &&
    typeof value.title === "string"
  );
}

function normalizeTodos(value) {
  if (!Array.isArray(value)) return [];
  return value.filter(isTodo).map((todo) => ({ ...todo, completed: todo.completed === true }));
}

function useArchive() {
  const dbRef = useRef(null);
  const [status, setStatus] = useState("Loading");
  const [records, setRecords] = useState([]);

  useEffect(() => {
    let cancelled = false;

    openArchiveDb()
      .then(async (db) => {
        if (cancelled) {
          db.close();
          return;
        }
        dbRef.current = db;
        const loaded = await loadArchive(db);
        if (cancelled) return;
        setRecords(loaded);
        setStatus("Ready");
      })
      .catch(() => {
        if (!cancelled) setStatus("Unavailable");
      });

    return () => {
      cancelled = true;
      dbRef.current?.close();
      dbRef.current = null;
    };
  }, []);

  async function archive(todos) {
    const db = dbRef.current;
    if (!db || todos.length === 0) return [];
    const added = await archiveTodos(db, todos);
    setRecords((previous) => [...added, ...previous]);
    return added;
  }

  async function remove(id) {
    const db = dbRef.current;
    if (!db) return false;
    await deleteArchived(db, id);
    setRecords((previous) => previous.filter((record) => record.id !== id));
    return true;
  }

  return { status, records, archive, remove };
}

export function App() {
  const [storedTodos, setStoredTodos] = useLocalStorage("todo-app:todos", []);
  const [storedDraft, setDraft, removeDraft] = useSessionStorage("todo-app:draft", "");
  const [storedFilter, setFilter] = useSessionStorage("todo-app:filter", "all");
  const [themeCookie, setThemeCookie] = useCookie("todo_theme", "light");
  const [owner, setOwner, removeOwner] = useCookie("todo_owner", "");
  const [ownerInput, setOwnerInput] = useState("");
  const archive = useArchive();

  const todos = normalizeTodos(storedTodos);
  const draft = typeof storedDraft === "string" ? storedDraft : "";
  const filter = FILTERS.includes(storedFilter) ? storedFilter : "all";
  const theme = themeCookie === "dark" ? "dark" : "light";

  const updateTodos = (update) => setStoredTodos((previous) => update(normalizeTodos(previous)));

  const visibleTodos = todos.filter((todo) => {
    if (filter === "active") return !todo.completed;
    if (filter === "completed") return todo.completed;
    return true;
  });
  const activeCount = todos.filter((todo) => !todo.completed).length;

  function handleDraftChange(text) {
    if (text === "") removeDraft();
    else setDraft(text);
  }

  function handleAdd(event) {
    event.preventDefault();
    const title = draft.trim();
    if (!title) return;
    updateTodos((list) => [...list, { id: createId(), title, completed: false }]);
    removeDraft();
  }

  async function handleArchive() {
    const completed = todos.filter((todo) => todo.completed);
    try {
      const added = await archive.archive(completed);
      const archivedIds = new Set(added.map((record) => record.id));
      updateTodos((list) => list.filter((todo) => !archivedIds.has(todo.id)));
    } catch {
      // Transaction failed: the todos stay in the active list.
    }
  }

  async function handleRestore(record) {
    try {
      if (!(await archive.remove(record.id))) return;
      updateTodos((list) => [...list, { id: record.id, title: record.title, completed: false }]);
    } catch {
      // Delete failed: the record stays archived.
    }
  }

  async function handleDeleteArchived(record) {
    try {
      await archive.remove(record.id);
    } catch {
      // Delete failed: the record stays archived.
    }
  }

  return (
    <div className="todo-app" data-testid="todo-app" data-theme={theme}>
      <div className="todo-shell">
        <header className="todo-header">
          <h1 data-testid="owner-heading">{owner ? `${owner}'s todos` : "My todos"}</h1>
          <button
            type="button"
            data-testid="theme-toggle"
            onClick={() => setThemeCookie(theme === "dark" ? "light" : "dark")}
          >
            {theme === "dark" ? "Light mode" : "Dark mode"}
          </button>
        </header>

        <section className="panel row" aria-label="Owner">
          <label htmlFor="owner-input">Your name</label>
          <input
            id="owner-input"
            type="text"
            data-testid="owner-input"
            value={ownerInput}
            onChange={(event) => setOwnerInput(event.target.value)}
          />
          <button
            type="button"
            data-testid="save-owner"
            onClick={() => {
              const name = ownerInput.trim();
              if (name) setOwner(name);
              else removeOwner();
            }}
          >
            Save name
          </button>
          <button type="button" data-testid="clear-owner" onClick={removeOwner}>
            Clear name
          </button>
        </section>

        <section className="panel" aria-label="Todos">
          <form className="row" onSubmit={handleAdd}>
            <label htmlFor="new-todo" className="muted">
              New todo
            </label>
            <input
              id="new-todo"
              type="text"
              data-testid="new-todo"
              placeholder="What needs doing?"
              value={draft}
              onChange={(event) => handleDraftChange(event.target.value)}
            />
            <button type="submit" data-testid="add-todo">
              Add
            </button>
          </form>

          <div className="row" style={{ marginTop: "0.75rem" }}>
            {FILTERS.map((name) => (
              <button
                key={name}
                type="button"
                data-testid={`filter-${name}`}
                aria-pressed={filter === name}
                onClick={() => setFilter(name)}
              >
                {name[0].toUpperCase() + name.slice(1)}
              </button>
            ))}
            <span className="muted">
              <span data-testid="todo-count">{activeCount}</span> left
            </span>
          </div>

          <ul className="list" data-testid="todo-list">
            {visibleTodos.map((todo) => (
              <li key={todo.id} data-testid="todo-item">
                <input
                  type="checkbox"
                  data-testid="todo-toggle"
                  aria-label={`Toggle ${todo.title}`}
                  checked={todo.completed}
                  onChange={() =>
                    updateTodos((list) =>
                      list.map((item) =>
                        item.id === todo.id ? { ...item, completed: !item.completed } : item,
                      ),
                    )
                  }
                />
                <span
                  data-testid="todo-title"
                  className={todo.completed ? "grow done" : "grow"}
                >
                  {todo.title}
                </span>
                <button
                  type="button"
                  data-testid="todo-delete"
                  aria-label={`Delete ${todo.title}`}
                  onClick={() => updateTodos((list) => list.filter((item) => item.id !== todo.id))}
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="panel" aria-label="Archive">
          <div className="row">
            <h2 style={{ margin: 0 }}>Archive</h2>
            <span className="muted" data-testid="archive-status">
              {archive.status}
            </span>
            <span className="muted">
              <span data-testid="archive-count">{archive.records.length}</span> archived
            </span>
            <button
              type="button"
              data-testid="archive-completed"
              disabled={archive.status !== "Ready"}
              onClick={handleArchive}
            >
              Archive completed
            </button>
          </div>
          <ul className="list" data-testid="archive-list">
            {archive.records.map((record) => (
              <li key={record.id} data-testid="archive-item">
                <span data-testid="archive-title" className="grow">
                  {record.title}
                </span>
                <button
                  type="button"
                  data-testid="archive-restore"
                  onClick={() => handleRestore(record)}
                >
                  Restore
                </button>
                <button
                  type="button"
                  data-testid="archive-delete"
                  onClick={() => handleDeleteArchived(record)}
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
