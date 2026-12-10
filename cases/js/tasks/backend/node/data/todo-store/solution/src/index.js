import express from "express";
import { db } from "./db.js";

const app = express();
app.use(express.json());

function cleanTitle(value) {
  return String(value ?? "").trim();
}

function toTodo(row) {
  return { id: row.id, title: row.title, done: Boolean(row.done) };
}

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.get("/todos", (_req, res) => {
  const rows = db.prepare("SELECT id, title, done FROM todos ORDER BY id").all();
  res.json(rows.map(toTodo));
});

app.post("/todos", (req, res) => {
  const title = cleanTitle(req.body?.title);
  if (!title) {
    res.status(400).json({ error: "title required" });
    return;
  }
  const info = db.prepare("INSERT INTO todos (title, done) VALUES (?, 0)").run(title);
  const row = db.prepare("SELECT id, title, done FROM todos WHERE id = ?").get(info.lastInsertRowid);
  res.status(201).json(toTodo(row));
});

app.get("/todos/:id", (req, res) => {
  const row = db.prepare("SELECT id, title, done FROM todos WHERE id = ?").get(req.params.id);
  if (!row) {
    res.status(404).json({ error: "not found" });
    return;
  }
  res.json(toTodo(row));
});

app.patch("/todos/:id", (req, res) => {
  const row = db.prepare("SELECT id, title, done FROM todos WHERE id = ?").get(req.params.id);
  if (!row) {
    res.status(404).json({ error: "not found" });
    return;
  }
  const title = req.body?.title === undefined ? row.title : cleanTitle(req.body.title);
  if (!title) {
    res.status(400).json({ error: "title required" });
    return;
  }
  const done = req.body?.done === undefined ? row.done : req.body.done ? 1 : 0;
  db.prepare("UPDATE todos SET title = ?, done = ? WHERE id = ?").run(title, done, req.params.id);
  const updated = db.prepare("SELECT id, title, done FROM todos WHERE id = ?").get(req.params.id);
  res.json(toTodo(updated));
});

app.delete("/todos/:id", (req, res) => {
  const info = db.prepare("DELETE FROM todos WHERE id = ?").run(req.params.id);
  if (info.changes === 0) {
    res.status(404).json({ error: "not found" });
    return;
  }
  res.status(204).end();
});

const port = Number(process.env.PORT || 0);
app.listen(port);

export { app };
