const crypto = require("crypto");
const db = require("./db");

// w bazie trzymamy tylko hash tokenu, surowy token idzie wylacznie w linku
function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

// tworzy nowy token i uniewaznia poprzednie niewykorzystane tokeny tego samego typu
function createEmailToken(userId, purpose, ttlMs) {
  const token = crypto.randomBytes(32).toString("hex"); // utworzenie losowego tokena
  const now = Date.now();

  return new Promise((resolve, reject) => {
    db.run(
      `UPDATE email_tokens 
       SET used_at = ? 
       WHERE user_id = ? 
       AND purpose = ? 
       AND used_at IS NULL`,
      [now, userId, purpose],
      (err) => {
        if (err) return reject(err);

        db.run(
          `INSERT INTO email_tokens (user_id, token_hash, purpose, expires_at) VALUES (?, ?, ?, ?)`,
          [userId, hashToken(token), purpose, now + ttlMs],
          (err) => (err ? reject(err) : resolve(token))
        );
      }
    );
  });
}

// zuzywa token: jednym zapytaniem sprawdza czy jest wazny i oznacza go jako uzyty
// zwraca user_id albo null (nieznany, uzyty, wygasly albo innego typu)
function consumeEmailToken(token, purpose) {
  const now = Date.now();

  return new Promise((resolve, reject) => {
    db.get(
      `UPDATE email_tokens 
       SET used_at = ?
       WHERE token_hash = ? 
       AND purpose = ? 
       AND used_at IS NULL 
       AND expires_at > ?
       RETURNING user_id`,
      [now, hashToken(token), purpose, now],
      (err, row) => (err ? reject(err) : resolve(row ? row.user_id : null))
    );
  });
}

module.exports = { hashToken, createEmailToken, consumeEmailToken };