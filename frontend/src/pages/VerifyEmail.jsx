import { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useSearchParams, useLocation } from "react-router-dom";

import AuthCard from "../components/AuthCard";
import { verifyEmail, resendVerification } from "../api/auth";

// strona z linku aktywacyjnego (/verify-email?token=...)
// bez tokenu albo przy zlym linku pokazuje formularz wyslania nowego linku
//
// status:
//   "verifying" - sprawdzanie tokenu
//   "form"      - formularz (message = blad)
//   "sent"      - nowy link wyslany
//   "verified"  - konto potwierdzone
function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const location = useLocation();
  const navigate = useNavigate();

  const [status, setStatus] = useState(token ? "verifying" : "form");
  const [message, setMessage] = useState("");

  // email ze strony logowania, zeby nie wpisywac go drugi raz
  const [email, setEmail] = useState(location.state?.email ?? "");

  // StrictMode w dev uruchamia useEffect dwa razy, a token jest jednorazowy -
  // ref pilnuje, zeby wyslac go tylko raz
  const alreadySent = useRef(false);

  useEffect(() => {
    if (!token || alreadySent.current) return;
    alreadySent.current = true;

    verifyEmail(token)
      .then((data) => {
        setMessage(data.message);
        setStatus("verified");
      })
      .catch((err) => {
        setMessage(err.message);
        setStatus("form");
      });
  }, [token]);

  async function handleResend(e) {
    e.preventDefault();
    setMessage("");

    try {
      const data = await resendVerification(email);
      setMessage(data.message);
      setStatus("sent");
    } catch (err) {
      setMessage(err.message);
      // konto juz potwierdzone - ten sam ekran co po weryfikacji
      if (err.code === "ALREADY_VERIFIED") setStatus("verified");
    }
  }

  return (
    <AuthCard title="Weryfikacja email">
      {status === "verifying" && <p className="login-success">Sprawdzanie linku...</p>}

      {status === "sent" && <p className="login-success">{message}</p>}

      {status === "verified" && (
        <div className="login-body">
          <p className="login-success">{message}</p>
          <button className="login-button" onClick={() => navigate("/login")}>
            Przejdź do logowania
          </button>
        </div>
      )}

      {status === "form" && (
        <>
          <form className="login-form" onSubmit={handleResend}>
            <p className="login-footer">Wyślij nowy link aktywacyjny:</p>
            <input
              className="login-input"
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <button className="login-button" type="submit">
              Wyślij link
            </button>
          </form>

          {message && <p className="login-error">{message}</p>}
        </>
      )}

      {/* po potwierdzeniu jest przycisk "Przejdz do logowania" */}
      {status !== "verified" && (
        <div className="login-footer">
          <Link to="/login" className="login-link">Wróć do logowania</Link>
        </div>
      )}
    </AuthCard>
  );
}

export default VerifyEmail;
