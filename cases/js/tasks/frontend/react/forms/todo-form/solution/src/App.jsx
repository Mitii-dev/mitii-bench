import { useState } from "react";

export function App() {
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");
  const [items, setItems] = useState([]);

  function onSubmit(event) {
    event.preventDefault();
    const next = title.trim();
    if (!next) {
      setError("Title is required");
      return;
    }
    setItems((current) => [...current, { id: crypto.randomUUID(), title: next }]);
    setTitle("");
    setError("");
  }

  return (
    <main>
      <h1>Todos</h1>
      <form onSubmit={onSubmit}>
        <label>
          Title
          <input value={title} onChange={(event) => setTitle(event.target.value)} />
        </label>
        <button type="submit">Add</button>
      </form>
      {error ? <p>{error}</p> : null}
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            {item.title}
            <button
              type="button"
              onClick={() => setItems((current) => current.filter((entry) => entry.id !== item.id))}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
    </main>
  );
}
