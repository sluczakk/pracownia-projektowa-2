const express = require("express");
const bcrypt = require("bcryptjs");
const db = require("../db");
const { validateUsername, validatePassword, validateEmail } = require("../validation");
const { authMiddleware, signToken } = require("../middleware/token");
const { createEmailToken, consumeEmailToken } = require("../emailTokens");
const { rateLimit } = require("../rateLimit");
const { emailEnabled, sendVerificationEmail, sendPasswordResetEmail } = require("../mailer");

const router = express.Router();

const VERIFY_TOKEN_TTL = 24 * 60 * 60 * 1000; // 24h - weryfikacja email
const RESET_TOKEN_TTL = 60 * 60 * 1000;       // 1h - reset hasla
const EMAIL_COOLDOWN = 60 * 1000;             // max 1 mail danego typu na minute na adres

// email zawsze porownujemy malymi literami i bez spacji
function normalizeEmail(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

// token z linku to zawsze 64 znaki hex - inne wartosci odrzucamy bez pytania bazy
function isTokenFormat(token) {
  return typeof token === "string" && /^[0-9a-f]{64}$/.test(token);
}

// helpery do dzialania na bazie danych sqlite3 zeby dalo sie uzywac await
function dbGet(sql, params) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => (err ? reject(err) : resolve(row)));
  });
}

function dbRun(sql, params) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      err ? reject(err) : resolve(this);
    });
  });
}

// ograniczenie liczby maili
// trzymane w pamieci, klucz tylko dla istniejacych kont
const lastEmailSent = new Map();

function canSendEmail(kind, email) {
  const key = `${kind}:${email}`;
  const last = lastEmailSent.get(key);
  if (last && Date.now() - last < EMAIL_COOLDOWN) return false;
  lastEmailSent.set(key, Date.now());
  return true;
}

// wysylka w tle - odpowiedz HTTP idzie od razu, wiec czas odpowiedzi nie zdradza,
// czy mail byl wysylany (wysylka trwa ~1s); bledy tylko logujemy
function sendInBackground(label, fn) {
  fn().catch((e) => console.error(`${label} failed:`, e.message));
}

async function sendVerificationLink(userId, email) {
  const token = await createEmailToken(userId, "verify", VERIFY_TOKEN_TTL);
  await sendVerificationEmail(email, `${process.env.APP_URL}/verify-email?token=${token}`);
}

// hash do porownania, gdy konto nie istnieje - logowanie zawsze wykonuje bcrypt.compare,
// wiec odpowiedz dla nieistniejacego konta nie jest szybsza (timing attack)
const DUMMY_HASH = bcrypt.hashSync("dummy-password-for-timing", 10);

// odpowiedz dla tras wymagajacych emaili, gdy EMAIL_ENABLED=false
const EMAIL_DISABLED = { message: "Wysyłanie emaili jest wyłączone na tym serwerze" };

// frontend pyta, ktore funkcje sa wlaczone - zeby nie pokazywac linkow do resetu hasla itp.
router.get("/auth/features", (req, res) => {
  res.json({ emailEnabled });
});

// ======== konta uzytkownikow ========

const REGISTER_MESSAGE = "Konto utworzone. Sprawdź skrzynkę email - wysłaliśmy link aktywacyjny.";

const registerLimit = rateLimit({ name: "register", windowMs: 15 * 60 * 1000, max: 20 });

router.post("/auth/register", registerLimit, async (req, res) => {
  const { password, repeatedpassword } = req.body ?? {};
  const email = normalizeEmail(req.body?.email);
  const username = typeof req.body?.username === "string" ? req.body.username.trim() : "";

  const emailError = validateEmail(email);
  if (emailError) return res.status(400).json({ message: emailError });

  const usernameError = validateUsername(username);
  if (usernameError) return res.status(400).json({ message: usernameError });

  const passwordError = validatePassword(password);
  if (passwordError) return res.status(400).json({ message: passwordError });

  if (password !== repeatedpassword) {
    return res.status(400).json({ message: "Hasła nie pasują" });
  }

  try {
    // nazwy uzytkownikow sa publiczne (lista /users), wiec "nazwa zajeta" niczego nie zdradza
    // sprawdzamy ja PRZED insertem - inaczej przy zajetej nazwie i emailu nie wiadomo, ktory UNIQUE zglosi blad
    const taken = await dbGet(`SELECT id FROM users WHERE username = ?`, [username]);
    if (taken) return res.status(409).json({ message: "Ta nazwa jest już zajęta" });

    const hashedPassword = await bcrypt.hash(password, 10);

    let result;
    try {
      result = await dbRun(
        `INSERT INTO users (email, username, password, email_verified) VALUES (?, ?, ?, ?)`,
        [email, username, hashedPassword, emailEnabled ? 0 : 1]
      );
    } catch (err) {
      if (err.message.includes("users.username")) {
        // ktos zajal nazwe miedzy SELECT a INSERT
        return res.status(409).json({ message: "Ta nazwa jest już zajęta" });
      }
      if (!err.message.includes("users.email")) throw err;

      // email juz zarejestrowany
      return res.status(409).json({ message: "Email już istnieje" });
    }

    const userId = result.lastID;

    // emaile wylaczone - bez weryfikacji, konto od razu aktywne, logujemy jak dawniej
    if (!emailEnabled) {
      const user = { id: userId, email };
      const token = signToken({ ...user, token_version: 0 }); // nowe konto ma zawsze wersje 0
      return res.status(201).json({ token, user });
    }

    res.status(201).json({ message: REGISTER_MESSAGE });
    canSendEmail("verify", email); // start cooldownu - "wyslij ponownie" zadziala dopiero po minucie
    sendInBackground("Verification email", () => sendVerificationLink(userId, email));
  } catch (e) {
    console.error("Register error:", e.message);
    if (!res.headersSent) res.status(500).json({ message: "Błąd bazy danych" });
  }
});

// logowanie
router.post("/auth/login", async (req, res) => {
  const email = normalizeEmail(req.body?.email);
  const password = req.body?.password;

  // bcrypt.compare z nie-stringiem rzuca wyjatek
  if (typeof password !== "string") {
    return res.status(401).json({ message: "Nieprawidłowe hasło" });
  }

  try {
    const user = await dbGet(`SELECT * FROM users WHERE email = ?`, [email]);

    if (!user) {
      return res.status(404).json({ message: "Użytkownik o podanym emailu nie istnieje" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Nieprawidłowe hasło" });
    }

    // sprawdzane dopiero po hasle - o statusie weryfikacji dowie sie tylko ktos, kto zna haslo
    if (emailEnabled && !user.email_verified) {
      return res.status(403).json({
        code: "EMAIL_NOT_VERIFIED",
        message: "Adres email nie jest potwierdzony. Kliknij link z maila aktywacyjnego.",
      });
    }

    const token = signToken(user);

    res.json({
      token,
      user: { id: user.id, email: user.email },
    });
  } catch (e) {
    console.error("Login error:", e.message);
    res.status(500).json({ message: "Błąd bazy danych" });
  }
});

router.get("/auth/verifytoken", authMiddleware, (req, res) => {
  res.json({ user: req.user });
});

// ======== weryfikacja email ========

// potwierdzenie adresu - token z linku w mailu
router.post("/auth/verify-email", async (req, res) => {
  const token = req.body?.token;
  const invalid = { message: "Link aktywacyjny jest nieprawidłowy, wygasł albo został już użyty" };

  if (!isTokenFormat(token)) return res.status(400).json(invalid);

  try {
    const userId = await consumeEmailToken(token, "verify");
    if (!userId) return res.status(400).json(invalid);

    await dbRun(`UPDATE users SET email_verified = 1 WHERE id = ?`, [userId]);
    res.json({ message: "Adres email potwierdzony. Możesz się zalogować." });
  } catch (e) {
    console.error("Verify email error:", e.message);
    res.status(500).json({ message: "Błąd bazy danych" });
  }
});

// ponowne wyslanie linku aktywacyjnego
const resendLimit = rateLimit({ name: "resend-verification", windowMs: 15 * 60 * 1000, max: 5 });

router.post("/auth/resend-verification", resendLimit, async (req, res) => {
  if (!emailEnabled) return res.status(503).json(EMAIL_DISABLED);

  const email = normalizeEmail(req.body?.email);

  const emailError = validateEmail(email);
  if (emailError) return res.status(400).json({ message: emailError });

  try {
    const user = await dbGet(`SELECT id, email_verified FROM users WHERE email = ?`, [email]);

    if (!user) {
      return res.status(404).json({ message: "Nie znaleziono konta z tym adresem email" });
    }

    if (user.email_verified) {
      return res.status(409).json({
        code: "ALREADY_VERIFIED",
        message: "To konto jest już potwierdzone. Możesz się zalogować.",
      });
    }

    // max 1 mail na minute na adres - zeby nie dalo sie zasypac czyjejs skrzynki
    if (!canSendEmail("verify", email)) {
      return res.status(429).json({ message: "Link został wysłany przed chwilą. Spróbuj ponownie za minutę." });
    }
 
    await sendVerificationLink(user.id, email);
    res.json({ message: "Wysłaliśmy nowy link aktywacyjny. Sprawdź skrzynkę email." });
  } catch (e) {
    console.error("Resend verification error:", e.message);
    res.status(500).json({ message: "Nie udało się wysłać maila. Spróbuj ponownie później." });
  }
});

// ======== reset hasla ========

// prosba o link do resetu hasla
router.post("/auth/forgot-password", async (req, res) => {
  if (!emailEnabled) return res.status(503).json(EMAIL_DISABLED);

  const email = normalizeEmail(req.body?.email);

  const emailError = validateEmail(email);
  if (emailError) return res.status(400).json({ message: emailError });

  try {
    const user = await dbGet(`SELECT id FROM users WHERE email = ?`, [email]);

    if (!user) {
      return res.status(404).json({ message: "Nie znaleziono konta z tym adresem email" });
    }

    // max 1 mail na minute na adres
    if (!canSendEmail("reset", email)) {
      return res.status(429).json({ message: "Link został wysłany przed chwilą. Spróbuj ponownie za minutę." });
    }

    // createEmailToken uniewaznia poprzednie linki resetu - dziala tylko najnowszy
    const token = await createEmailToken(user.id, "reset", RESET_TOKEN_TTL);
    await sendPasswordResetEmail(email, `${process.env.APP_URL}/reset-password?token=${token}`);

    res.json({ message: "Wysłaliśmy link do ustawienia nowego hasła. Sprawdź skrzynkę email." });
  } catch (e) {
    console.error("Forgot password error:", e.message);
    res.status(500).json({ message: "Nie udało się wysłać maila. Spróbuj ponownie później." });
  }
});

// zmiana hasla z profilu (zalogowany uzytkownik) - gdy emaile sa wlaczone, haslo zmienia sie
// tylko przez link wyslany na email konta.
router.post("/auth/password-change-link", authMiddleware, async (req, res) => {
  if (!emailEnabled) return res.status(503).json(EMAIL_DISABLED);

  try {
    const user = await dbGet(`SELECT id, email FROM users WHERE id = ?`, [req.user.id]);
    if (!user) return res.status(404).json({ message: "Nie znaleziono użytkownika" });

    if (!canSendEmail("reset", user.email)) {
      return res.status(429).json({ message: "Link został wysłany przed chwilą. Spróbuj ponownie za minutę." });
    }

    // ten sam mechanizm co "nie pamietasz hasla" - link prowadzi do /reset-password
    const token = await createEmailToken(user.id, "reset", RESET_TOKEN_TTL);
    await sendPasswordResetEmail(user.email, `${process.env.APP_URL}/reset-password?token=${token}`);

    res.json({ message: "Wysłaliśmy link do zmiany hasła na Twój adres email. Link jest ważny 1 godzinę." });
  } catch (e) {
    console.error("Password change link error:", e.message);
    res.status(500).json({ message: "Nie udało się wysłać maila. Spróbuj ponownie później." });
  }
});

// ustawienie nowego hasla - token z linku w mailu
router.post("/auth/reset-password", async (req, res) => {
  if (!emailEnabled) return res.status(503).json(EMAIL_DISABLED);

  const { token, password, repeatedpassword } = req.body ?? {};
  const invalid = { message: "Link do resetu hasła jest nieprawidłowy lub wygasł" };

  if (!isTokenFormat(token)) return res.status(400).json(invalid);

  // haslo sprawdzamy przed zuzyciem tokenu
  const passwordError = validatePassword(password);
  if (passwordError) return res.status(400).json({ message: passwordError });

  if (password !== repeatedpassword) {
    return res.status(400).json({ message: "Hasła nie pasują" });
  }

  try {
    const userId = await consumeEmailToken(token, "reset");
    if (!userId) return res.status(400).json(invalid);

    const hashedPassword = await bcrypt.hash(password, 10);

    // klikniecie linku z maila dowodzi tez dostepu do skrzynki, wiec przy okazji potwierdzamy email
    // token_version + 1 -> wszystkie dotychczasowe sesje (np. atakujacego, ktory znal stare haslo) wygasaja
    await dbRun(
      `UPDATE users 
       SET password = ?, token_version = token_version + 1 
       WHERE id = ?`,
      [hashedPassword, userId]
    );

    res.json({ message: "Hasło zostało zmienione, a wszystkie urządzenia wylogowane. Możesz się zalogować." });
  } catch (e) {
    console.error("Reset password error:", e.message);
    res.status(500).json({ message: "Błąd bazy danych" });
  }
});

module.exports = router;
