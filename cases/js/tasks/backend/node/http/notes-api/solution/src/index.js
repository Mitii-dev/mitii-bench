import express from "express";

const app = express();
app.use(express.json());

const notes = [];
let nextId = 1;

function cleanTitle(value) {
  return String(value ?? "").trim();
}

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.get("/notes", (_req, res) => {
  res.json(notes);
});

app.post("/notes", (req, res) => {
  const title = cleanTitle(req.body?.title);
  if (!title) {
    res.status(400).json({ error: "title required" });
    return;
  }
  const note = { id: nextId++, title };
  notes.push(note);
  res.status(201).json(note);
});

app.get("/notes/:id", (req, res) => {
  const note = notes.find((item) => String(item.id) === String(req.params.id));
  if (!note) {
    res.status(404).json({ error: "not found" });
    return;
  }
  res.json(note);
});

app.patch("/notes/:id", (req, res) => {
  const note = notes.find((item) => String(item.id) === String(req.params.id));
  if (!note) {
    res.status(404).json({ error: "not found" });
    return;
  }
  const title = cleanTitle(req.body?.title);
  if (!title) {
    res.status(400).json({ error: "title required" });
    return;
  }
  note.title = title;
  res.json(note);
});

app.delete("/notes/:id", (req, res) => {
  const index = notes.findIndex((item) => String(item.id) === String(req.params.id));
  if (index === -1) {
    res.status(404).json({ error: "not found" });
    return;
  }
  notes.splice(index, 1);
  res.status(204).end();
});

const port = Number(process.env.PORT || 0);
app.listen(port);

export { app };
