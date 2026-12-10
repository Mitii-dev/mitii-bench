import { useState } from "react";

export function App() {
  const [note, setNote] = useState("");
  const [search, setSearch] = useState("");
  const [notes, setNotes] = useState([]);

  function save(event) {
    event.preventDefault();
    const next = note.trim();
    if (!next) return;
    setNotes((current) => [...current, next]);
    setNote("");
  }

  const visible = notes.filter((item) =>
    item.toLowerCase().includes(search.trim().toLowerCase()),
  );

  return (
    <main>
      <h1>Notes</h1>
      <form onSubmit={save}>
        <label>
          Note
          <input value={note} onChange={(event) => setNote(event.target.value)} />
        </label>
        <button type="submit">Save</button>
      </form>
      <label>
        Search
        <input value={search} onChange={(event) => setSearch(event.target.value)} />
      </label>
      <ul>
        {visible.map((item, index) => (
          <li key={`${item}-${index}`}>{item}</li>
        ))}
      </ul>
    </main>
  );
}
