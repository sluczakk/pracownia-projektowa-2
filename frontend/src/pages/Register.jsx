import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";

import AuthCard from "../components/AuthCard";
import { isLoggedIn, saveToken, register } from "../api/auth";

function Register({ setUser }) {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: "",
    username: "",
    password: "",
    repeatedpassword: "",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // zalogowany -> strona glowna
  if (isLoggedIn()) return <Navigate to="/" replace />;

  function handleChange(e) {
    // name pola (np. "username") wybiera, ktore pole zmieniamy
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault(); // bez przeladowania strony
    setError("");

    try {
      const data = await register(form);

      // emaile wylaczone - backend od razu zwraca token
      if (data.token) {
        saveToken(data.token);
        setUser(data.user);
        navigate("/");
        return;
      }

      // trzeba potwierdzic email - komunikat zamiast formularza
      setSuccess(data.message);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <AuthCard title="Zarejestruj konto">
      {success ? (
        <p className="login-success">{success}</p>
      ) : (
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
            type="text"
            name="username"
            placeholder="Nazwa użytkownika"
            value={form.username}
            onChange={handleChange}
            maxLength={20}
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
          <input
            className="login-input"
            type="password"
            name="repeatedpassword"
            placeholder="Powtórz hasło"
            value={form.repeatedpassword}
            onChange={handleChange}
            required
          />
          <button className="login-button" type="submit">
            Zarejestruj konto
          </button>
        </form>
      )}

      {error && <p className="login-error">{error}</p>}

      <div className="login-footer">
        Masz już konto? <Link to="/login" className="login-link">Zaloguj się</Link>
      </div>
    </AuthCard>
  );
}

export default Register;
