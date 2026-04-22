const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const cors = require("cors");
const path = require("path");

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

const db = new sqlite3.Database("./todo.db", (err) => {
  if (err) {
    console.error("DB接続エラー:", err.message);
  } else {
    console.log("DBに接続しました");
  }
});

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'todo',
      deadline TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.all("PRAGMA table_info(tasks)", [], (err, columns) => {
    if (err) {
      console.error("テーブル確認エラー:", err.message);
      return;
    }

    const columnNames = columns.map((col) => col.name);

    if (!columnNames.includes("status")) {
      db.run(`ALTER TABLE tasks ADD COLUMN status TEXT NOT NULL DEFAULT 'todo'`);
    }

    if (!columnNames.includes("deadline")) {
      db.run(`ALTER TABLE tasks ADD COLUMN deadline TEXT`);
    }
  });
});

app.get("/api/tasks", (req, res) => {
  db.all("SELECT * FROM tasks ORDER BY id DESC", [], (err, rows) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: "取得失敗" });
    }
    res.json(rows);
  });
});

app.post("/api/tasks", (req, res) => {
  const { title, deadline } = req.body;

  if (!title || title.trim() === "") {
    return res.status(400).json({ error: "タイトルを入力してください" });
  }

  db.run(
    "INSERT INTO tasks (title, status, deadline) VALUES (?, 'todo', ?)",
    [title.trim(), deadline || null],
    function (err) {
      if (err) {
        console.error(err);
        return res.status(500).json({ error: "追加失敗" });
      }

      db.get("SELECT * FROM tasks WHERE id = ?", [this.lastID], (err, row) => {
        if (err) {
          console.error(err);
          return res.status(500).json({ error: "追加後取得失敗" });
        }
        res.status(201).json(row);
      });
    }
  );
});

app.delete("/api/tasks/:id", (req, res) => {
  const { id } = req.params;

  db.run("DELETE FROM tasks WHERE id = ?", [id], function (err) {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: "削除失敗" });
    }
    res.json({ message: "削除しました" });
  });
});

app.patch("/api/tasks/:id/status", (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  const allowedStatus = ["todo", "done", "hold"];

  if (!allowedStatus.includes(status)) {
    return res.status(400).json({ error: "不正なstatusです" });
  }

  db.run(
    "UPDATE tasks SET status = ? WHERE id = ?",
    [status, id],
    function (err) {
      if (err) {
        console.error(err);
        return res.status(500).json({ error: "更新失敗" });
      }

      db.get("SELECT * FROM tasks WHERE id = ?", [id], (err, row) => {
        if (err) {
          console.error(err);
          return res.status(500).json({ error: "更新後取得失敗" });
        }
        res.json(row);
      });
    }
  );
});

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.listen(PORT, "0.0.0.0", () => {
  console.log("サーバー起動中");
  console.log(`PC: http://localhost:${PORT}`);
  console.log(`スマホ: http://192.168.11.59:${PORT}`);
});