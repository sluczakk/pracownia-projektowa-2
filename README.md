# Tester umiejętności programowania

Aplikacja webowa z zadaniami programistycznymi: użytkownik pisze rozwiązanie w przeglądarce (Python, Java, C++), a backend uruchamia kod w izolowanych kontenerach Dockera i sprawdza go na testach.

- **frontend/** – React + Vite (edytor Monaco), w produkcji serwowany przez nginx
- **backend/** – Node.js + Express, baza SQLite, logowanie JWT, e-maile przez SMTP (nodemailer)
- **backend/docker-images/** – obrazy `runcode-python`, `runcode-java`, `runcode-cpp`, w których wykonywany jest kod użytkownika

## Wymagania

- Docker Desktop / Docker Engine z Docker Compose v2
## Szybki start (lokalnie, Docker)

1. Utwórz plik `.env` w katalogu głównym projektu (obok `docker-compose.dev.yml`) – przykład niżej.
2. Uruchom:

   ```bash
   docker compose -f docker-compose.dev.yml up --build
   ```

3. Otwórz:
   - frontend: http://localhost:5173
   - API: http://localhost:3000

Wariant „produkcyjny” lokalnie (nginx na porcie 80, API pod `/api`):

```bash
docker compose up --build
```

→ http://localhost

## Przykładowy `.env` do testów lokalnych

Najprostsza konfiguracja – **e-maile wyłączone**: nie trzeba żadnego serwera SMTP, nowe konta są od razu zweryfikowane, a reset hasła poprzez e-mail jest niedostępny.

```dotenv
# ===== Logowanie (JWT) =====
# WYMAGANE, min. 32 znaki - bez tego backend się nie uruchomi.
# Wygeneruj własny: node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
JWT_SECRET=lokalny-klucz-testowy-zmien-mnie-0123456789abcdef

# ===== E-mail =====
# false = brak weryfikacji konta i resetu hasła, SMTP niepotrzebne
EMAIL_ENABLED=false
```

### Wariant z e-mailami (testowa skrzynka Ethereal)

Żeby przetestować weryfikację konta i reset hasła bez prawdziwej skrzynki, załóż darmowe konto testowe na https://ethereal.email („Create Ethereal Account”) i wpisz wygenerowane dane. Maile nie wychodzą na zewnątrz – podgląd jest w zakładce *Messages* na ethereal.email.

```dotenv
JWT_SECRET=lokalny-klucz-testowy-zmien-mnie-0123456789abcdef

EMAIL_ENABLED=true
SMTP_HOST=smtp.ethereal.email
SMTP_PORT=587
SMTP_USER=twoj-login@ethereal.email
SMTP_PASS=haslo-z-ethereal
MAIL_FROM="Tester Programowania <twoj-login@ethereal.email>"
APP_URL=http://localhost:5173
```

Port `465` włącza połączenie SSL, każdy inny – STARTTLS. Wynik połączenia widać w logach backendu (`SMTP gotowe` / `Błąd SMTP: ...`).
