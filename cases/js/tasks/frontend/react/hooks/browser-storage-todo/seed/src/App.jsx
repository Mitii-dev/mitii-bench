import { useState } from "react";
import { useCookie, useLocalStorage, useSessionStorage } from "./storage.js";
import "./App.css";

const FILTERS = ["all", "active", "completed"];

export function App() {
  const [todos, setTodos] = useLocalStorage("todo-app:todos", []);
  const [draft, setDraft] = useSessionStorage("todo-app:draft", "");
  const [filter, setFilter] = useSessionStorage("todo-app:filter", "all");
  const [theme, setTheme] = useCookie("todo_theme", "light");
  const [owner, setOwner, removeOwner] = useCookie("todo_owner", "");
  const [ownerInput, setOwnerInput] = useState("");

  // TODO: move the archive into IndexedDB (database "todo-app", store "archive").
  const [archive, setArchive] = useState([]);
  const archiveStatus = "Ready";

  const visibleTodos = todos.filter((todo) => {
    if (filter === "active") return !todo.completed;
    if (filter === "completed") return todo.completed;
    return true;
  });
  const activeCount = todos.filter((todo) => !todo.completed).length;

  function handleAdd(event) {
    event.preventDefault();
    const title = draft.trim();
    if (!title) return;
    setTodos([...todos, { id: String(Date.now()), title, completed: false }]);
    setDraft("");
  }

  function handleArchive() {
    const completed = todos.filter((todo) => todo.completed);
    const archivedAt = new Date();
    setArchive([
      ...completed.map((todo) => ({ ...todo, completed: true, archivedAt })),
      ...archive,
    ]);
    setTodos(todos.filter((todo) => !todo.completed));
  }

  function handleRestore(record) {
    setArchive(archive.filter((item) => item.id !== record.id));
    setTodos([...todos, { id: record.id, title: record.title, completed: false }]);
  }

  return (
    <div className="todo-app" data-testid="todo-app" data-theme={theme}>
      <div className="todo-shell">
        <header className="todo-header">
          <h1 data-testid="owner-heading">{owner ? `${owner}'s todos` : "My todos"}</h1>
          <button
            type="button"
            data-testid="theme-toggle"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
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
              onChange={(event) => setDraft(event.target.value)}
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
                    setTodos(
                      todos.map((item) =>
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
                  onClick={() => setTodos(todos.filter((item) => item.id !== todo.id))}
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
              {archiveStatus}
            </span>
            <span className="muted">
              <span data-testid="archive-count">{archive.length}</span> archived
            </span>
            <button
              type="button"
              data-testid="archive-completed"
              disabled={archiveStatus !== "Ready"}
              onClick={handleArchive}
            >
              Archive completed
            </button>
          </div>
          <ul className="list" data-testid="archive-list">
            {archive.map((record) => (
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
                  onClick={() => setArchive(archive.filter((item) => item.id !== record.id))}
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
