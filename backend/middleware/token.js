const { promisify } = require("util");
const jwt = require("jsonwebtoken");
const db = require("../db");

const dbGet = promisify(db.get.bind(db)); // db.get, ale z await zamiast callbacka

// klucz do podpisywania tokenow JWT - w .env
const SECRET_KEY = process.env.JWT_SECRET;

if (!SECRET_KEY || SECRET_KEY.length < 32) {
  console.error("JWT_SECRET nie jest ustawiony albo jest za krotki (min. 32 znaki) - ustaw go w .env");
  process.exit(1);
}

const TOKEN_TTL = "7d";

// tworzenie tokena logowania; tv = token_version uzytkownika w chwili logowania
// user musi miec pola id, email, token_version
function signToken(user) {
  return jwt.sign(
    { id: user.id, 
      email: user.email, 
      tv: user.token_version },
    SECRET_KEY,
    { expiresIn: TOKEN_TTL }
  );
}

// zwraca dane zalogowanego uzytkownika z tokena albo null (brak tokena, zly, wygasly lub uniewazniony)
async function getUser(req) {
  try {
    const token = req.headers.authorization?.split(" ")[1]; // "Bearer <token>"

    // odszyfrowanie tokenu
    const decoded = jwt.verify(token, SECRET_KEY, { algorithms: ["HS256"] });

    // po zmianie hasla token_version w bazie rosnie -> stare tokeny sa niewazne
    const row = await dbGet(`SELECT token_version FROM users WHERE id = ?`, [decoded.id]);
    
    if (row && row.token_version === decoded.tv) {
      return decoded; // zwracamy odszyfrowany token (dane uzytkownika)
    }
    return null;

  } catch (err) {
    // nie logujemy errora jesli zly token, bo zle tokeny to normalna sytuacja
    if (!(err instanceof jwt.JsonWebTokenError))
      console.error("Token check error: ", err.message); // logowanie bledu ktory nie jest bledem tokenu
    return null;
  }
}

// sciezki tylko dla zalogowanych korzystają z authMiddleware
async function authMiddleware(req, res, next) {
  req.user = await getUser(req);
  if (!req.user) return res.status(401).json({ message: "Sesja wygasła - zaloguj się ponownie" });
  next();
}

module.exports = { authMiddleware, getUser, signToken };
