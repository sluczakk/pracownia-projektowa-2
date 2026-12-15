const sqlite3 = require("sqlite3").verbose();
const fs = require("fs");
const path = require("path");

// baza danych sqlite3
const dbPath = process.env.DATABASE_PATH || "/home/data/database_testerumiejetnosciprogramowania.sqlite";
//console.log("resolved DB path: ", path.resolve(dbPath));

fs.mkdirSync(path.dirname(dbPath), { recursive: true }); // tworzenie sciezki z plikiem bazy danych jesli nie istnieje

// polaczenei z baza danycch
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error("DB error:", err.message);
  } else {
    //console.log("Connected to SQLite DB");
  }
});

// Tabela z uzytkownikami
db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      email_verified INTEGER NOT NULL DEFAULT 0,
      token_version INTEGER NOT NULL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
});

// Tabela z rozwiazanymi zadaniami
db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS solved_exercises (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      exercise_id TEXT NOT NULL,
      language TEXT NOT NULL,
			code TEXT,
      solved_at DATETIME DEFAULT CURRENT_TIMESTAMP,

      UNIQUE(user_id, exercise_id, language),

      FOREIGN KEY(user_id) REFERENCES users(id)
    )
  `);
});

// Tabela z tokenami email (weryfikacja konta, reset hasla)
db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS email_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      token_hash TEXT UNIQUE NOT NULL,
      purpose TEXT NOT NULL CHECK (purpose IN ('verify', 'reset')),
      expires_at INTEGER NOT NULL,
      used_at INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  db.run(`CREATE INDEX IF NOT EXISTS idx_email_tokens_user ON email_tokens(user_id, purpose)`);
});

// wlacza w sqlite egzekwowanie kluczy obcych
db.run("PRAGMA foreign_keys = ON");

module.exports = db;
