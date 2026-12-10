import { useState } from "react";

const TASKS = [
  { title: "Write notes", status: "open" },
  { title: "Review checks", status: "open" },
  { title: "Ship release", status: "done" },
];

export function App() {
  const [filter, setFilter] = useState("all");
  const visible = TASKS.filter((task) => filter === "all" || task.status === filter);

  return (
    <main>
      <h1>Tasks</h1>
      <button type="button" onClick={() => setFilter("all")}>
        All
      </button>
      <button type="button" onClick={() => setFilter("open")}>
        Open
      </button>
      <button type="button" onClick={() => setFilter("done")}>
        Done
      </button>
      <ul>
        {visible.map((task) => (
          <li key={task.title}>{task.title}</li>
        ))}
      </ul>
    </main>
  );
}
