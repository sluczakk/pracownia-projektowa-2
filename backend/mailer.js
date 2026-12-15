// https://nodemailer.com/
const nodemailer = require("nodemailer");

// EMAIL_ENABLED=false - calkowite wylaczenie emaili: brak polaczenia SMTP (ustawienia SMTP niepotrzebne),
// brak weryfikacji konta i brak resetu hasla
// domyslnie WLACZONE - brak zmiennej na produkcji nie wylaczy zabezpieczenia
const emailEnabled = process.env.EMAIL_ENABLED !== "false";

let transporter = null;

if (emailEnabled) {
  const port = Number(process.env.SMTP_PORT) || 587;

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  // sprawdzenie polaczenia przy starcie 
  transporter.verify()
    .then(() => console.log("SMTP gotowe"))
    .catch((err) => console.error("Błąd SMTP:", err.message));
} else {
  console.log("Email disabled (EMAIL_ENABLED=false) - brak weryfikacji e-mailem, brak połączenia z SMTP");
}

async function send(to, subject, text, html) {
  // przy wylaczonych emailach trasy nie powinny tu w ogole dojsc
  if (!transporter) throw new Error("Email is disabled");

  const info = await transporter.sendMail({ from: process.env.MAIL_FROM, to, subject, text, html });

  // ethereal link do podgladu maila w przegladarce
  //const preview = nodemailer.getTestMessageUrl(info);
  //if (preview) console.log("Email preview:", preview);
}

async function sendVerificationEmail(to, link) {
  await send(
    to,
    "Potwierdź swój adres email", // tytul
    `Kliknij link, aby potwierdzić konto (ważny 24h):\n${link}\n\nJeśli to nie Ty zakładałeś konto, zignoruj tę wiadomość.`, 
    `<p>Kliknij link, aby potwierdzić konto (ważny 24h):</p>
     <p><a href="${link}">Potwierdź email</a></p>
     <p>Jeśli to nie Ty zakładałeś konto, zignoruj tę wiadomość.</p>`
  );
}

async function sendPasswordResetEmail(to, link) {
  await send(
    to,
    "Reset hasła",
    `Kliknij link, aby ustawić nowe hasło (ważny 1h):\n${link}\n\nJeśli to nie Ty prosiłeś o reset, zignoruj tę wiadomość - hasło się nie zmieni.`,
    `<p>Kliknij link, aby ustawić nowe hasło (ważny 1h):</p>
     <p><a href="${link}">Ustaw nowe hasło</a></p>
     <p>Jeśli to nie Ty prosiłeś o reset, zignoruj tę wiadomość - hasło się nie zmieni.</p>`
  );
}

module.exports = { emailEnabled, sendVerificationEmail, sendPasswordResetEmail };
