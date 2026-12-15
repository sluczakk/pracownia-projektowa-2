const express = require("express");
const db = require("../db");

const router = express.Router();

// publiczna lista uzytkownikow (ranking)
router.get("/users", (req, res) => {
  db.all(
    `
    SELECT
      u.id,
      u.username,
      COUNT(DISTINCT s.exercise_id)                     AS total,
      COUNT(CASE WHEN s.language = 'python' THEN 1 END) AS python,
      COUNT(CASE WHEN s.language = 'java'   THEN 1 END) AS java,
      COUNT(CASE WHEN s.language = 'cpp'    THEN 1 END) AS cpp
    FROM users u
    LEFT JOIN solved_exercises s ON s.user_id = u.id
    GROUP BY u.id
    `,
    [],
    (err, rows) => {
      if (err) return res.status(500).json({ message: "Błąd bazy danych" });
      res.json(rows);
    }
  );
});

// publiczny profil + historia rozwiazan 
router.get("/users/:id", (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ message: "Nieprawidłowe id" });
  }

  db.get(
    `SELECT id, username, created_at FROM users WHERE id = ?`,
    [id],
    (err, user) => {
      if (err) return res.status(500).json({ message: "Błąd bazy danych" });
      if (!user) return res.status(404).json({ message: "Nie znaleziono użytkownika" });

      db.all(
        `
        SELECT exercise_id, language, solved_at
        FROM solved_exercises
        WHERE user_id = ?
        ORDER BY solved_at DESC, id DESC
        `,
        [id],
        (err, history) => {
          if (err) return res.status(500).json({ message: "Błąd bazy danych" });
          res.json({ user, history });
        }
      );
    }
  );
});

module.exports = router;
