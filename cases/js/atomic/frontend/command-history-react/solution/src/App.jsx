import React, { useReducer, useRef, useState } from "react";

const HISTORY_LIMIT = 5;

const initialState = {
  tasks: [],
  undoStack: [],
  redoStack: [],
  activeGroup: null,
  status: "Add a task to begin.",
};

function applyCommand(tasks, command) {
  if (command.type === "group") {
    return command.commands.reduce(
      (currentTasks, childCommand) => applyCommand(currentTasks, childCommand),
      tasks,
    );
  }

  if (command.type === "add") {
    const nextTasks = [...tasks];
    nextTasks.splice(command.index, 0, command.task);
    return nextTasks;
  }

  if (command.type === "delete") {
    return tasks.filter((task) => task.id !== command.task.id);
  }

  if (command.type === "completion") {
    return tasks.map((task) =>
      task.id === command.taskId
        ? { ...task, completed: command.completed }
        : task,
    );
  }

  return tasks;
}

function undoCommand(tasks, command) {
  if (command.type === "group") {
    return [...command.commands]
      .reverse()
      .reduce(
        (currentTasks, childCommand) => undoCommand(currentTasks, childCommand),
        tasks,
      );
  }

  if (command.type === "add") {
    return tasks.filter((task) => task.id !== command.task.id);
  }

  if (command.type === "delete") {
    const nextTasks = [...tasks];
    nextTasks.splice(command.index, 0, command.task);
    return nextTasks;
  }

  if (command.type === "completion") {
    return tasks.map((task) =>
      task.id === command.taskId
        ? { ...task, completed: command.previousCompleted }
        : task,
    );
  }

  return tasks;
}

function pushUndoEntry(undoStack, command) {
  return [...undoStack, command].slice(-HISTORY_LIMIT);
}

function historyReducer(state, action) {
  switch (action.type) {
    case "EXECUTE": {
      const nextTasks = applyCommand(state.tasks, action.command);

      if (state.activeGroup) {
        return {
          ...state,
          tasks: nextTasks,
          redoStack: [],
          activeGroup: {
            ...state.activeGroup,
            commands: [...state.activeGroup.commands, action.command],
          },
          status: `${action.description} Added to the open group.`,
        };
      }

      return {
        ...state,
        tasks: nextTasks,
        undoStack: pushUndoEntry(state.undoStack, action.command),
        redoStack: [],
        status: action.description,
      };
    }

    case "STATUS":
      return {
        ...state,
        status: action.message,
      };

    case "START_GROUP": {
      if (state.activeGroup) {
        return {
          ...state,
          status: "A command group is already open.",
        };
      }

      return {
        ...state,
        activeGroup: {
          commands: [],
        },
        status: "Command group started.",
      };
    }

    case "END_GROUP": {
      if (!state.activeGroup) {
        return {
          ...state,
          status: "There is no open command group.",
        };
      }

      const commands = state.activeGroup.commands;

      if (commands.length === 0) {
        return {
          ...state,
          activeGroup: null,
          status: "Empty command group closed. No history entry created.",
        };
      }

      const groupCommand = {
        type: "group",
        commands,
      };

      return {
        ...state,
        activeGroup: null,
        undoStack: pushUndoEntry(state.undoStack, groupCommand),
        status: `Command group committed (${commands.length} operations).`,
      };
    }

    case "UNDO": {
      if (state.activeGroup) {
        return {
          ...state,
          status: "Finish the open command group before undoing.",
        };
      }

      if (state.undoStack.length === 0) {
        return {
          ...state,
          status: "Nothing to undo.",
        };
      }

      const command = state.undoStack[state.undoStack.length - 1];

      return {
        ...state,
        tasks: undoCommand(state.tasks, command),
        undoStack: state.undoStack.slice(0, -1),
        redoStack: [...state.redoStack, command],
        status: "Last command undone.",
      };
    }

    case "REDO": {
      if (state.activeGroup) {
        return {
          ...state,
          status: "Finish the open command group before redoing.",
        };
      }

      if (state.redoStack.length === 0) {
        return {
          ...state,
          status: "Nothing to redo.",
        };
      }

      const command = state.redoStack[state.redoStack.length - 1];

      return {
        ...state,
        tasks: applyCommand(state.tasks, command),
        undoStack: pushUndoEntry(state.undoStack, command),
        redoStack: state.redoStack.slice(0, -1),
        status: "Last command redone.",
      };
    }

    default:
      return state;
  }
}

export function App() {
  const [state, dispatch] = useReducer(historyReducer, initialState);
  const [taskName, setTaskName] = useState("");
  const nextId = useRef(1);

  function addTask(event) {
    event.preventDefault();

    const name = taskName.trim();

    if (!name) {
      dispatch({
        type: "STATUS",
        message: "Task name cannot be empty.",
      });
      return;
    }

    const task = {
      id: nextId.current++,
      name,
      completed: false,
    };

    dispatch({
      type: "EXECUTE",
      command: {
        type: "add",
        task,
        index: state.tasks.length,
      },
      description: `Added "${name}".`,
    });

    setTaskName("");
  }

  function deleteTask(task) {
    const index = state.tasks.findIndex(
      (currentTask) => currentTask.id === task.id,
    );

    if (index === -1) return;

    dispatch({
      type: "EXECUTE",
      command: {
        type: "delete",
        task,
        index,
      },
      description: `Deleted "${task.name}".`,
    });
  }

  function toggleTask(task) {
    dispatch({
      type: "EXECUTE",
      command: {
        type: "completion",
        taskId: task.id,
        previousCompleted: task.completed,
        completed: !task.completed,
      },
      description: `Marked "${task.name}" ${
        task.completed ? "incomplete" : "complete"
      }.`,
    });
  }

  function handleUndo() {
    dispatch({ type: "UNDO" });
  }

  function handleRedo() {
    dispatch({ type: "REDO" });
  }

  function handleStartGroup() {
    dispatch({ type: "START_GROUP" });
  }

  function handleEndGroup() {
    dispatch({ type: "END_GROUP" });
  }

  return (
    <main style={styles.page}>
      <div style={styles.container}>
        <header style={styles.header}>
          <p style={styles.eyebrow}>Command pattern / React</p>
          <h1>Command History Manager</h1>
          <p>
            Manage task operations with reversible commands, grouped changes,
            and bounded history.
          </p>
        </header>

        <section style={styles.panel}>
          <h2>Task editor</h2>

          <form onSubmit={addTask} style={styles.form}>
            <div style={styles.inputGroup}>
              <label htmlFor="task-input">Task name</label>
              <input
                id="task-input"
                data-testid="task-input"
                value={taskName}
                onChange={(event) => setTaskName(event.target.value)}
                placeholder="Enter a task"
                style={styles.input}
              />
            </div>

            <button
              type="submit"
              data-testid="add-task"
              style={styles.primaryButton}
            >
              Add Task
            </button>
          </form>

          <div style={styles.taskHeader}>
            <h3>Tasks</h3>
            <span data-testid="task-count">{state.tasks.length} tasks</span>
          </div>

          <ul data-testid="task-list" style={styles.taskList}>
            {state.tasks.length === 0 ? (
              <li style={styles.emptyState}>No tasks yet.</li>
            ) : (
              state.tasks.map((task) => (
                <li
                  key={task.id}
                  data-testid={`task-item-${task.id}`}
                  style={styles.taskItem}
                >
                  <label style={styles.taskLabel}>
                    <input
                      type="checkbox"
                      data-testid={`complete-task-${task.id}`}
                      checked={task.completed}
                      onChange={() => toggleTask(task)}
                    />
                    <span
                      style={{
                        textDecoration: task.completed
                          ? "line-through"
                          : "none",
                        color: task.completed ? "#64748b" : "#0f172a",
                      }}
                    >
                      {task.name}
                    </span>
                  </label>

                  <button
                    type="button"
                    data-testid={`delete-task-${task.id}`}
                    aria-label={`Delete ${task.name}`}
                    onClick={() => deleteTask(task)}
                    style={styles.deleteButton}
                  >
                    Delete
                  </button>
                </li>
              ))
            )}
          </ul>
        </section>

        <section style={styles.panel}>
          <h2>History controls</h2>

          <div style={styles.buttonRow}>
            <button
              type="button"
              data-testid="undo-button"
              onClick={handleUndo}
              disabled={state.undoStack.length === 0 || !!state.activeGroup}
              style={styles.secondaryButton}
            >
              Undo
            </button>

            <button
              type="button"
              data-testid="redo-button"
              onClick={handleRedo}
              disabled={state.redoStack.length === 0 || !!state.activeGroup}
              style={styles.secondaryButton}
            >
              Redo
            </button>
          </div>

          <div style={styles.metrics}>
            <div style={styles.metric}>
              <span>Undo entries</span>
              <strong data-testid="undo-count">{state.undoStack.length}</strong>
            </div>

            <div style={styles.metric}>
              <span>Redo entries</span>
              <strong data-testid="redo-count">{state.redoStack.length}</strong>
            </div>

            <div style={styles.metric}>
              <span>History limit</span>
              <strong data-testid="history-limit">{HISTORY_LIMIT}</strong>
            </div>
          </div>
        </section>

        <section style={styles.panel}>
          <h2>Command grouping</h2>

          <div style={styles.buttonRow}>
            <button
              type="button"
              data-testid="start-group"
              onClick={handleStartGroup}
              disabled={!!state.activeGroup}
              style={styles.secondaryButton}
            >
              Start group
            </button>

            <button
              type="button"
              data-testid="end-group"
              onClick={handleEndGroup}
              disabled={!state.activeGroup}
              style={styles.secondaryButton}
            >
              End group
            </button>
          </div>

          <p data-testid="group-status" style={styles.groupStatus}>
            {state.activeGroup
              ? `Group open: ${state.activeGroup.commands.length} operations`
              : "No command group open."}
          </p>
        </section>

        <p
          data-testid="history-status"
          role="status"
          aria-live="polite"
          style={styles.status}
        >
          {state.status}
        </p>
      </div>
    </main>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    padding: "36px 18px",
    background: "#f1f5f9",
    color: "#0f172a",
    fontFamily: "Inter, system-ui, sans-serif",
  },
  container: {
    maxWidth: "850px",
    margin: "0 auto",
  },
  header: {
    marginBottom: "26px",
  },
  eyebrow: {
    color: "#64748b",
    fontSize: "12px",
    fontWeight: 800,
    letterSpacing: "1.4px",
    textTransform: "uppercase",
  },
  panel: {
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "12px",
    padding: "20px",
    marginBottom: "18px",
  },
  form: {
    display: "flex",
    alignItems: "end",
    gap: "12px",
    flexWrap: "wrap",
  },
  inputGroup: {
    flex: "1 1 240px",
    display: "grid",
    gap: "7px",
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "11px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    fontSize: "14px",
  },
  primaryButton: {
    padding: "11px 16px",
    border: "none",
    borderRadius: "7px",
    background: "#1d4ed8",
    color: "#ffffff",
    fontWeight: 700,
    cursor: "pointer",
  },
  secondaryButton: {
    padding: "10px 15px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    background: "#ffffff",
    color: "#0f172a",
    fontWeight: 600,
    cursor: "pointer",
  },
  buttonRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: "10px",
  },
  taskHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: "24px",
  },
  taskList: {
    listStyle: "none",
    padding: 0,
    margin: "12px 0 0",
  },
  taskItem: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "12px",
    padding: "12px 0",
    borderTop: "1px solid #e2e8f0",
  },
  taskLabel: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
  },
  deleteButton: {
    border: "1px solid #fecaca",
    background: "#fff",
    color: "#b91c1c",
    borderRadius: "6px",
    padding: "6px 10px",
    cursor: "pointer",
  },
  emptyState: {
    color: "#64748b",
    padding: "16px 0",
    borderTop: "1px solid #e2e8f0",
  },
  metrics: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
    gap: "12px",
    marginTop: "18px",
  },
  metric: {
    display: "grid",
    gap: "5px",
    padding: "12px",
    background: "#f8fafc",
    borderRadius: "8px",
    color: "#64748b",
    fontSize: "13px",
  },
  groupStatus: {
    marginBottom: 0,
    color: "#475569",
    fontSize: "13px",
  },
  status: {
    padding: "12px 14px",
    background: "#e2e8f0",
    borderRadius: "8px",
    color: "#334155",
    fontSize: "13px",
  },
};
