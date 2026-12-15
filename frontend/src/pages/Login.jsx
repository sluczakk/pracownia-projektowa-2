import { useState, useEffect } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";

import AuthCard from "../components/AuthCard";
import { isLoggedIn, saveToken, login, fetchFeatures } from "../api/auth";

function Login({ setUser }) {
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  // haslo poprawne, ale email niepotwierdzony - pokazujemy link do ponownej wysylki
  const [notVerified, setNotVerified] = useState(false);
  // czy serwer wysyla emaile; false na start, zeby link do resetu hasla nie mignal
  const [emailEnabled, setEmailEnabled] = useState(false);

  useEffect(() => {
    fetchFeatures()
      .then((data) => setEmailEnabled(Boolean(data.emailEnabled)))
      .catch(() => {}); // bez odpowiedzi nie pokazujemy linku
  }, []);

  // zalogowany -> strona glowna
  if (isLoggedIn()) return <Navigate to="/" replace />;

  function handleChange(e) {
    // name pola ("email" / "password") wybiera, ktore pole zmieniamy
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault(); // bez przeladowania strony
    setError("");
    setNotVerified(false);

    try {
      const data = await login(form);
      saveToken(data.token);
      setUser(data.user);
      navigate("/");
    } catch (err) {
      setError(err.message);
      setNotVerified(err.code === "EMAIL_NOT_VERIFIED");
    }
  }

  return (
    <AuthCard title="Login">
      <form className="login-form" onSubmit={handleSubmit}>
        <input
          className="login-input"
          type="email"
          name="email"
          placeholder="Email"
          value={form.email}
          onChange={handleChange}
          required
        />
        <input
          className="login-input"
          type="password"
          name="password"
          placeholder="Hasło"
          value={form.password}
          onChange={handleChange}
          required
        />
        <button className="login-button" type="submit">
          Login
        </button>
      </form>

      {error && <p className="login-error">{error}</p>}

      {notVerified && (
        <div className="login-footer">
          Nie dostałeś maila?{" "}
          {/* email w state routera, nie w URL - nie trafi do historii przegladarki */}
          <Link to="/verify-email" state={{ email: form.email }} className="login-link">
            Wyślij nowy link
          </Link>
        </div>
      )}

      {emailEnabled && (
        <div className="login-footer">
          <Link to="/forgot-password" className="login-link">Nie pamiętasz hasła?</Link>
        </div>
      )}

      <div className="login-footer">
        Nie masz konta? <Link to="/register" className="login-link">Zarejestruj się</Link>
      </div>
    </AuthCard>
  );
}

export default Login;
