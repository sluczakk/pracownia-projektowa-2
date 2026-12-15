const express = require("express");
const db = require("../db");
const exercises = require("../exercises");
const { authMiddleware } = require("../middleware/token");

const router = express.Router();

// pobieranie zadan programistycznych

// lista zadan, zadania przechowywane na backendzie
router.get("/exercises", (req, res) => {
  const list = Object.values(exercises).map((ex) => ({
    id: ex.id,
    title: ex.title,
    difficulty: ex.difficulty,
    description: ex.description
  }));

  res.json(list);
});

// informacje o pojedynczym zadaniu, przechowywane na backendzie
router.get("/exercises/:id", (req, res) => {
  const exercise = exercises[req.params.id];

  if (!exercise) {
    return res.status(404).json({ message: "Zadania nie znaleziono" });
  }

  res.json({
    id: exercise.id,
    title: exercise.title,
    difficulty: exercise.difficulty,
    description: exercise.longdescription
  });
});

// zadania rozwiazane przez uzytkownika, przechowywane w bazie daych
router.get("/solved-exercises", authMiddleware, (req, res) => {
  db.all(
    `
    SELECT exercise_id, language, solved_at
    FROM solved_exercises
    WHERE user_id = ?
    ORDER BY solved_at DESC, id DESC
    `,
    [req.user.id],
    (err, rows) => {
      if (err) {
        return res.status(500).json({ message: "Błąd bazy danych" });
      }

      res.json(rows);
    }
  );
});

// jezyki i kod pojedynczego rozwiazanego zadania, przechowywane w bazie daych
router.get("/solved-exercises/:exerciseId", authMiddleware, (req, res) => {
  const { exerciseId } = req.params;

  db.all(
    `
    SELECT language, code, solved_at
    FROM solved_exercises
    WHERE user_id = ? AND exercise_id = ?
    `,
    [req.user.id, exerciseId],
    (err, rows) => {
      if (err) {
        return res.status(500).json({ message: "Błąd bazy danych" });
      }
      //console.log(rows);
      res.json(rows);
    }
  );
});

module.exports = router;