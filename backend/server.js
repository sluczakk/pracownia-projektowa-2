const express = require("express");
const cors = require("cors");

const { cleanupContainers } = require("./runner/containers");

const app = express();
app.disable("x-powered-by"); // nie zdradzamy, ze serwer dziala na Express

const PORT = process.env.PORT || 3000;

// przed backendem stoi dokladnie jeden serwer posredniczacy (nginx), wiec ufamy tylko adresowi, ktory on dopisal
app.set("trust proxy", 1);

if (process.env.NODE_ENV !== "production") app.use(cors()); // frontend w dev dziala na innym porcie niz backend, bez tego przegladarka blokuje odpowiedzi API
app.use(express.json({ limit: "50kb" })); // zamiana JSON z treści requesta na obiekt JavaScript i zapisanie w req.body, limit 50kb

// routes (pelne sciezki sa zdefiniowane w plikach routes/)
app.use(require("./routes/auth"));      // /auth/register, /auth/login, /auth/verifytoken
app.use(require("./routes/profile"));   // /profile, /profile/password
app.use(require("./routes/run"));       // /run
app.use(require("./routes/exercises")); // /exercises, /solved-exercises
app.use(require("./routes/users"));     // /users, /users/:id

// (bezpieczenstwo:) obsluga bledow - szczegoly trafiaja tylko do logow serwera, klient dostaje krotki komunikat
// musi byc po wszystkich routes
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err); // jesli odpowiedz zaczela sie juz wysylac, nie mozna wyslac drugiej - oddajemy blad Expressowi

  const status = err.status || 500;
  if (status >= 500) console.error("Server error:", err);

  res.status(status).json({
    message: status >= 500 ? "Błąd serwera" : "Nieprawidłowe żądanie",
  });
});

// sprzatamy stare kontenery do uruchamiania kodu
cleanupContainers();

// uruchomienie aplikacji
app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});
