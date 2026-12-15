const express = require("express");
const bcrypt = require("bcryptjs");
const db = require("../db");
const { validatePassword } = require("../validation");
const { authMiddleware, signToken } = require("../middleware/token");
const { emailEnabled } = require("../mailer");

const router = express.Router();

// ======== profil uzytkownika ========

// dane profilu zalogowanego uzytkownika
router.get("/profile", authMiddleware, (req, res) => {
  db.get(
    `SELECT id, email, username, created_at 
     FROM users 
     WHERE id = ?`,
    [req.user.id],
    (err, user) => {
      if (err) return res.status(500).json({ message: "Błąd bazy danych" });
      if (!user) return res.status(404).json({ message: "Nie znaleziono użytkownika" });

      res.json(user);
    }
  );
});

// zmiana hasla formularzem (obecne + nowe haslo) - tylko gdy emaile sa wylaczone (EMAIL_ENABLED=false)
// przy wlaczonych emailach haslo zmienia sie linkiem z maila: POST /auth/password-change-link
router.put("/profile/password", authMiddleware, (req, res) => {
  if (emailEnabled) {
    return res.status(403).json({ message: "Hasło zmienisz linkiem wysłanym na email - użyj przycisku w profilu" });
  }

  const body = req.body ?? {};                  // dane z formularza, a jak ich nie ma, to pusty obiekt
  const currentPassword = body.currentPassword; // obecne hasło
  const newPassword = body.newPassword;         // nowe hasło
  const repeatedNewPassword = body.repeatedNewPassword; // powtórzone nowe hasło

  if (typeof currentPassword !== "string") {
    return res.status(400).json({ message: "Nieprawidłowe dane" });
  }

  const passwordError = validatePassword(newPassword);
  if (passwordError) return res.status(400).json({ message: passwordError });

  if (newPassword !== repeatedNewPassword) {
    return res.status(400).json({ message: "Nowe hasła nie pasują" });
  }

  db.get(`SELECT password FROM users WHERE id = ?`, [req.user.id], async (err, user) => {
    if (err) return res.status(500).json({ message: "Błąd bazy danych" });
    if (!user) return res.status(404).json({ message: "Nie znaleziono użytkownika" });

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Obecne hasło jest nieprawidłowe" });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // token_version + 1 wylogowuje wszystkie inne urzadzenia; temu urzadzeniu
    // odsylamy nowy token z nowa wersja, zeby uzytkownik zmieniajacy haslo zostal zalogowany
    db.get(
      `UPDATE users SET password = ?, token_version = token_version + 1 WHERE id = ?
       RETURNING id, email, token_version`,
      [hashedPassword, req.user.id],
      (err, updated) => {
        if (err) return res.status(500).json({ message: "Błąd bazy danych" });
        res.json({
          message: "Hasło zostało zmienione. Inne urządzenia zostały wylogowane.",
          token: signToken(updated),
        });
      }
    );
  });
});

module.exports = router;
