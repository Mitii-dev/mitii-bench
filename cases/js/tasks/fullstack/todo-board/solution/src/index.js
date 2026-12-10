import express from "express";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { db } from "./db.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json());

function cleanTitle(value) {
  return String(value ?? "").trim();
}

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.get("/todos", (_req, res) => {
  const rows = db.prepare("SELECT id, title, done FROM todos ORDER BY id").all();
  res.json(rows.map((row) => ({ id: row.id, title: row.title, done: Boolean(row.done) })));
});

app.post("/todos", (req, res) => {
  const title = cleanTitle(req.body?.title);
  if (!title) {
    res.status(400).json({ error: "title required" });
    return;
  }
  const info = db.prepare("INSERT INTO todos (title, done) VALUES (?, 0)").run(title);
  res.status(201).json({ id: Number(info.lastInsertRowid), title, done: false });
});

app.get("/", (_req, res) => {
  res.type("html").send(readFileSync(join(__dirname, "public", "index.html"), "utf8"));
});

const port = Number(process.env.PORT || 0);
app.listen(port);

export { app };
