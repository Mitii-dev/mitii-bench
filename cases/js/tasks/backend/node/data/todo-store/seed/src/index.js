import express from "express";
import { db } from "./db.js";

const app = express();
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.get("/todos", (_req, res) => {
  res.status(501).json({ error: "not implemented" });
});

void db;

const port = Number(process.env.PORT || 0);
app.listen(port);

export { app };
