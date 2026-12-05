import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

const PRIORITY_ORDER = { High: 0, Normal: 1, Low: 2 };
const TASK_DURATION = 1200;

const buttonStyle = {
  border: "1px solid #cbd5e1",
  borderRadius: 8,
  padding: "8px 12px",
  background: "#fff",
  color: "#172033",
  cursor: "pointer",
  fontWeight: 600,
};

const priorityColors = {
  High: { background: "#fee2e2", color: "#991b1b" },
  Normal: { background: "#fef3c7", color: "#92400e" },
  Low: { background: "#dbeafe", color: "#1e40af" },
};

const statusColors = {
  Queued: "#64748b",
  Running: "#2563eb",
  Completed: "#15803d",
  Cancelled: "#b91c1c",
};

export function App() {
  const [tasks, setTasks] = useState([]);
  const [taskName, setTaskName] = useState("");
  const [priority, setPriority] = useState("Normal");
  const [concurrency, setConcurrency] = useState(2);
  const [paused, setPaused] = useState(false);
  const nextId = useRef(1);
  const timers = useRef(new Map());

  const counts = useMemo(
    () => ({
      total: tasks.length,
      queued: tasks.filter((task) => task.status === "Queued").length,
      running: tasks.filter((task) => task.status === "Running").length,
      completed: tasks.filter((task) => task.status === "Completed").length,
    }),
    [tasks],
  );

  const addTask = useCallback(() => {
    const name = taskName.trim();
    if (!name) return;

    const task = {
      id: nextId.current++,
      name,
      priority,
      status: "Queued",
      createdAt: Date.now(),
    };

    setTasks((current) => [...current, task]);
    setTaskName("");
  }, [taskName, priority]);

  const cancelTask = useCallback((id) => {
    const timer = timers.current.get(id);
    if (timer !== undefined) {
      clearTimeout(timer);
      timers.current.delete(id);
    }

    setTasks((current) =>
      current.map((task) =>
        task.id === id &&
        (task.status === "Queued" || task.status === "Running")
          ? { ...task, status: "Cancelled" }
          : task,
      ),
    );
  }, []);

  // Dispatch queued tasks into available execution slots.
  useEffect(() => {
    if (paused) return;

    setTasks((current) => {
      const runningCount = current.filter(
        (task) => task.status === "Running",
      ).length;
      const availableSlots = Math.max(0, concurrency - runningCount);

      if (availableSlots === 0) return current;

      const queued = current
        .filter((task) => task.status === "Queued")
        .sort(
          (a, b) =>
            PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] ||
            a.createdAt - b.createdAt ||
            a.id - b.id,
        );

      if (queued.length === 0) return current;

      const selectedIds = new Set(
        queued.slice(0, availableSlots).map((task) => task.id),
      );

      return current.map((task) =>
        selectedIds.has(task.id) ? { ...task, status: "Running" } : task,
      );
    });
  }, [tasks, paused, concurrency]);

  // Each running task owns one completion timer.
  useEffect(() => {
    const runningIds = new Set(
      tasks.filter((task) => task.status === "Running").map((task) => task.id),
    );

    for (const [id, timer] of timers.current.entries()) {
      if (!runningIds.has(id)) {
        clearTimeout(timer);
        timers.current.delete(id);
      }
    }

    for (const task of tasks) {
      if (task.status !== "Running" || timers.current.has(task.id)) continue;

      const timer = setTimeout(() => {
        timers.current.delete(task.id);
        setTasks((current) =>
          current.map((item) =>
            item.id === task.id && item.status === "Running"
              ? { ...item, status: "Completed" }
              : item,
          ),
        );
      }, TASK_DURATION);

      timers.current.set(task.id, timer);
    }
  }, [tasks]);

  useEffect(() => {
    return () => {
      for (const timer of timers.current.values()) {
        clearTimeout(timer);
      }
      timers.current.clear();
    };
  }, []);

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#f1f5f9",
        color: "#172033",
        padding: 24,
        fontFamily: "Inter, system-ui, sans-serif",
      }}
    >
      <section
        data-testid="task-queue"
        style={{
          maxWidth: 980,
          margin: "0 auto",
          background: "#fff",
          border: "1px solid #e2e8f0",
          borderRadius: 16,
          padding: 24,
          boxShadow: "0 12px 32px rgba(15, 23, 42, 0.06)",
        }}
      >
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 16,
            flexWrap: "wrap",
          }}
        >
          <div>
            <h1 style={{ margin: 0, fontSize: 26 }}>Priority Task Queue</h1>
            <p style={{ margin: "6px 0 0", color: "#64748b" }}>
              Schedule and manage asynchronous jobs.
            </p>
          </div>
          <span
            data-testid="queue-status"
            style={{
              borderRadius: 999,
              padding: "7px 12px",
              fontWeight: 700,
              color: paused ? "#92400e" : "#166534",
              background: paused ? "#fef3c7" : "#dcfce7",
            }}
          >
            {paused ? "Paused" : "Running"}
          </span>
        </header>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(125px, 1fr))",
            gap: 12,
            margin: "24px 0",
          }}
        >
          {[
            ["Total", counts.total, "total-count"],
            ["Queued", counts.queued, "queued-count"],
            ["Running", counts.running, "running-count"],
            ["Completed", counts.completed, "completed-count"],
          ].map(([label, value, testId]) => (
            <div
              key={testId}
              style={{
                padding: 14,
                border: "1px solid #e2e8f0",
                borderRadius: 10,
                background: "#f8fafc",
              }}
            >
              <div style={{ color: "#64748b", fontSize: 13 }}>{label}</div>
              <strong data-testid={testId} style={{ fontSize: 25 }}>
                {value}
              </strong>
            </div>
          ))}
        </div>

        <section
          style={{
            display: "flex",
            gap: 12,
            alignItems: "end",
            flexWrap: "wrap",
            padding: 16,
            borderRadius: 12,
            background: "#f8fafc",
            border: "1px solid #e2e8f0",
          }}
        >
          <label style={{ flex: "1 1 220px", display: "grid", gap: 6 }}>
            <span style={{ fontSize: 13, fontWeight: 700 }}>Task name</span>
            <input
              data-testid="task-name"
              value={taskName}
              onChange={(event) => setTaskName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") addTask();
              }}
              placeholder="Enter a task name"
              style={{
                border: "1px solid #cbd5e1",
                borderRadius: 8,
                padding: 10,
                minWidth: 0,
              }}
            />
          </label>

          <label style={{ display: "grid", gap: 6 }}>
            <span style={{ fontSize: 13, fontWeight: 700 }}>Priority</span>
            <select
              data-testid="task-priority"
              value={priority}
              onChange={(event) => setPriority(event.target.value)}
              style={{ ...buttonStyle, minWidth: 120 }}
            >
              <option>High</option>
              <option>Normal</option>
              <option>Low</option>
            </select>
          </label>

          <button
            type="button"
            data-testid="add-task"
            onClick={addTask}
            disabled={!taskName.trim()}
            style={{
              ...buttonStyle,
              background: "#1d4ed8",
              color: "#fff",
              borderColor: "#1d4ed8",
              opacity: taskName.trim() ? 1 : 0.5,
            }}
          >
            Add task
          </button>
        </section>

        <section
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 16,
            flexWrap: "wrap",
            margin: "18px 0",
          }}
        >
          <label style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <strong>Concurrency limit</strong>
            <select
              data-testid="concurrency-limit"
              aria-label="Concurrency limit"
              value={concurrency}
              onChange={(event) => setConcurrency(Number(event.target.value))}
              style={buttonStyle}
            >
              {[1, 2, 3, 4, 5].map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>

          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              data-testid="pause-queue"
              onClick={() => setPaused(true)}
              disabled={paused}
              style={{ ...buttonStyle, opacity: paused ? 0.5 : 1 }}
            >
              Pause queue
            </button>
            <button
              type="button"
              data-testid="resume-queue"
              onClick={() => setPaused(false)}
              disabled={!paused}
              style={{
                ...buttonStyle,
                background: "#166534",
                color: "#fff",
                borderColor: "#166534",
                opacity: paused ? 1 : 0.5,
              }}
            >
              Resume queue
            </button>
          </div>
        </section>

        <section>
          <h2 style={{ fontSize: 18, marginBottom: 12 }}>Tasks</h2>
          <div data-testid="task-list" style={{ display: "grid", gap: 10 }}>
            {tasks.length === 0 ? (
              <p
                style={{
                  padding: 24,
                  textAlign: "center",
                  color: "#64748b",
                  border: "1px dashed #cbd5e1",
                  borderRadius: 10,
                }}
              >
                No tasks yet. Add a task to start the queue.
              </p>
            ) : (
              tasks.map((task) => (
                <article
                  key={task.id}
                  data-testid="task-item"
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 12,
                    flexWrap: "wrap",
                    padding: 14,
                    border: "1px solid #e2e8f0",
                    borderRadius: 10,
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <strong>{task.name}</strong>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        marginTop: 7,
                      }}
                    >
                      <span
                        data-testid="task-priority-label"
                        style={{
                          ...priorityColors[task.priority],
                          borderRadius: 999,
                          padding: "3px 8px",
                          fontSize: 12,
                          fontWeight: 700,
                        }}
                      >
                        {task.priority}
                      </span>
                      <span
                        data-testid="task-status"
                        style={{
                          color: statusColors[task.status],
                          fontSize: 13,
                          fontWeight: 700,
                        }}
                      >
                        {task.status}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    data-testid="cancel-task"
                    onClick={() => cancelTask(task.id)}
                    disabled={
                      task.status === "Completed" || task.status === "Cancelled"
                    }
                    style={{
                      ...buttonStyle,
                      color: "#b91c1c",
                      borderColor: "#fecaca",
                      opacity:
                        task.status === "Completed" ||
                        task.status === "Cancelled"
                          ? 0.45
                          : 1,
                    }}
                  >
                    Cancel
                  </button>
                </article>
              ))
            )}
          </div>
        </section>
      </section>
    </main>
  );
}
