import React, { useEffect, useState } from "react";

const STORAGE_KEY = "mitii-workspace-state";
const CURRENT_VERSION = 3;

const DEFAULT_DATA = {
  tasks: [],
  settings: {
    theme: "light",
  },
  nextId: 1,
};

function cloneDefaultData() {
  return {
    tasks: [],
    settings: { theme: "light" },
    nextId: 1,
  };
}

function isValidTask(task, titleKey, completedKey) {
  return (
    task &&
    Number.isInteger(task.id) &&
    task.id > 0 &&
    typeof task[titleKey] === "string" &&
    task[titleKey].trim().length > 0 &&
    typeof task[completedKey] === "boolean"
  );
}

function normalizeTheme(theme) {
  return theme === "dark" ? "dark" : "light";
}

function normalizeTasks(tasks, titleKey, completedKey) {
  if (!Array.isArray(tasks)) return [];

  return tasks
    .filter((task) => isValidTask(task, titleKey, completedKey))
    .map((task) => ({
      id: task.id,
      title: task[titleKey].trim(),
      completed: task[completedKey],
    }));
}

function calculateNextId(tasks) {
  return (
    tasks.reduce((highest, task) => {
      return Math.max(highest, task.id);
    }, 0) + 1
  );
}

function migrateV1ToV2(record) {
  const tasks = normalizeTasks(record.tasks, "title", "done");

  return {
    version: 2,
    data: {
      items: tasks.map((task) => ({
        id: task.id,
        label: task.title,
        completed: task.completed,
      })),
      preferences: {
        theme: normalizeTheme(record.theme),
      },
    },
  };
}

function migrateV2ToV3(record) {
  const tasks = normalizeTasks(record.data.items, "label", "completed");

  return {
    version: 3,
    data: {
      tasks,
      settings: {
        theme: normalizeTheme(record.data.preferences?.theme),
      },
      nextId: calculateNextId(tasks),
    },
  };
}

function validateV3(record) {
  if (
    !record ||
    record.version !== CURRENT_VERSION ||
    !record.data ||
    !Array.isArray(record.data.tasks) ||
    !record.data.settings ||
    typeof record.data.nextId !== "number" ||
    !Number.isInteger(record.data.nextId) ||
    record.data.nextId < 1
  ) {
    throw new Error("Invalid version 3 state");
  }

  const tasks = normalizeTasks(record.data.tasks, "title", "completed");

  return {
    tasks,
    settings: {
      theme: normalizeTheme(record.data.settings.theme),
    },
    nextId: Math.max(record.data.nextId, calculateNextId(tasks)),
  };
}

function migrateRecord(record) {
  if (!record || !Number.isInteger(record.version)) {
    throw new Error("Missing or invalid schema version");
  }

  let migrated = record;

  if (migrated.version === 1) {
    migrated = migrateV1ToV2(migrated);
  }

  if (migrated.version === 2) {
    migrated = migrateV2ToV3(migrated);
  }

  if (migrated.version !== CURRENT_VERSION) {
    throw new Error("Unsupported schema version");
  }

  return validateV3(migrated);
}

function createPersistedRecord(data) {
  return {
    version: CURRENT_VERSION,
    data: {
      tasks: data.tasks.map((task) => ({
        id: task.id,
        title: task.title,
        completed: task.completed,
      })),
      settings: {
        theme: data.settings.theme,
      },
      nextId: data.nextId,
    },
  };
}

function loadInitialState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);

    if (raw === null) {
      return {
        data: cloneDefaultData(),
        message: "Using a new workspace.",
      };
    }

    const parsed = JSON.parse(raw);
    const data = migrateRecord(parsed);
    const wasMigrated = parsed.version !== CURRENT_VERSION;

    if (wasMigrated) {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(createPersistedRecord(data)),
      );
    }

    return {
      data,
      message: wasMigrated
        ? "Workspace data migrated to version 3."
        : "Workspace data loaded.",
    };
  } catch {
    const data = cloneDefaultData();

    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(createPersistedRecord(data)),
      );
    } catch {
      // The interface remains usable if browser storage is unavailable.
    }

    return {
      data,
      message:
        "Stored data was corrupted or unsupported. Default workspace restored.",
    };
  }
}

const styles = {
  page: {
    minHeight: "100vh",
    padding: 32,
    fontFamily: "Arial, sans-serif",
    transition: "background 0.2s ease, color 0.2s ease",
  },
  container: {
    maxWidth: 720,
    margin: "0 auto",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 16,
    flexWrap: "wrap",
  },
  form: {
    display: "flex",
    gap: 8,
    marginTop: 24,
  },
  input: {
    flex: 1,
    minWidth: 0,
    padding: "11px 12px",
    border: "1px solid #9ca3af",
    borderRadius: 6,
    fontSize: 15,
  },
  button: {
    padding: "10px 14px",
    border: "1px solid #9ca3af",
    borderRadius: 6,
    cursor: "pointer",
    fontSize: 14,
  },
  taskList: {
    display: "grid",
    gap: 10,
    padding: 0,
    marginTop: 24,
    listStyle: "none",
  },
  task: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    padding: 14,
    border: "1px solid",
    borderRadius: 8,
  },
  status: {
    marginTop: 18,
    padding: 12,
    borderRadius: 6,
    fontSize: 14,
  },
};

export function App() {
  const [initial] = useState(loadInitialState);
  const [data, setData] = useState(initial.data);
  const [status, setStatus] = useState(initial.message);
  const [taskTitle, setTaskTitle] = useState("");

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(createPersistedRecord(data)),
      );
    } catch {
      setStatus("Workspace changes are not being saved to browser storage.");
    }
  }, [data]);

  const isDark = data.settings.theme === "dark";

  function addTask(event) {
    event.preventDefault();

    const title = taskTitle.trim();
    if (!title) {
      setStatus("Enter a task title before adding a task.");
      return;
    }

    setData((current) => ({
      ...current,
      tasks: [
        ...current.tasks,
        {
          id: current.nextId,
          title,
          completed: false,
        },
      ],
      nextId: current.nextId + 1,
    }));

    setTaskTitle("");
    setStatus("Task added and saved.");
  }

  function toggleTask(taskId) {
    setData((current) => ({
      ...current,
      tasks: current.tasks.map((task) =>
        task.id === taskId ? { ...task, completed: !task.completed } : task,
      ),
    }));
    setStatus("Task updated.");
  }

  function toggleTheme() {
    setData((current) => ({
      ...current,
      settings: {
        ...current.settings,
        theme: current.settings.theme === "light" ? "dark" : "light",
      },
    }));
    setStatus("Theme updated.");
  }

  function resetWorkspace() {
    setData(cloneDefaultData());
    setTaskTitle("");
    setStatus("Workspace reset to defaults.");
  }

  const pageStyle = {
    ...styles.page,
    background: isDark ? "#111827" : "#f3f4f6",
    color: isDark ? "#f9fafb" : "#111827",
  };

  const taskStyle = {
    ...styles.task,
    borderColor: isDark ? "#4b5563" : "#d1d5db",
    background: isDark ? "#1f2937" : "#ffffff",
  };

  const buttonStyle = {
    ...styles.button,
    background: isDark ? "#374151" : "#ffffff",
    color: isDark ? "#f9fafb" : "#111827",
  };

  return (
    <main style={pageStyle}>
      <div style={styles.container}>
        <header style={styles.header}>
          <div>
            <h1>Workspace Task Board</h1>
            <p>Persisted workspace with versioned state.</p>
          </div>

          <button
            type="button"
            data-testid="theme-toggle"
            onClick={toggleTheme}
            style={buttonStyle}
            aria-label="Toggle theme"
          >
            Switch to {isDark ? "light" : "dark"} theme
          </button>
        </header>

        <form onSubmit={addTask} style={styles.form}>
          <label
            htmlFor="task-title"
            style={{ position: "absolute", left: "-10000px" }}
          >
            Task title
          </label>
          <input
            id="task-title"
            data-testid="task-title-input"
            value={taskTitle}
            onChange={(event) => setTaskTitle(event.target.value)}
            placeholder="Enter a task title"
            style={styles.input}
          />
          <button type="submit" data-testid="add-task" style={buttonStyle}>
            Add Task
          </button>
        </form>

        <ul data-testid="task-list" style={styles.taskList}>
          {data.tasks.length === 0 ? (
            <li style={{ padding: 16, opacity: 0.75 }}>No tasks yet.</li>
          ) : (
            data.tasks.map((task) => (
              <li
                key={task.id}
                data-testid={`task-item-${task.id}`}
                style={taskStyle}
              >
                <input
                  type="checkbox"
                  data-testid={`task-complete-${task.id}`}
                  checked={task.completed}
                  onChange={() => toggleTask(task.id)}
                  aria-label={`Mark ${task.title} as completed`}
                />
                <span
                  style={{
                    flex: 1,
                    textDecoration: task.completed ? "line-through" : "none",
                  }}
                >
                  {task.title}
                </span>
              </li>
            ))
          )}
        </ul>

        <section
          data-testid="persistence-status"
          role="status"
          aria-live="polite"
          style={{
            ...styles.status,
            background: isDark ? "#374151" : "#e5e7eb",
          }}
        >
          {status}
        </section>

        <button
          type="button"
          data-testid="reset-state"
          onClick={resetWorkspace}
          style={{ ...buttonStyle, marginTop: 16 }}
        >
          Reset Workspace
        </button>
      </div>
    </main>
  );
}
