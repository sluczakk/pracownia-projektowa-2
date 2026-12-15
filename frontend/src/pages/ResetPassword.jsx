import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import AuthCard from "../components/AuthCard";
import { resetPassword, removeToken } from "../api/auth";

// strona z linku resetu hasla (/reset-password?token=...)
function ResetPassword({ setUser }) {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const navigate = useNavigate();

  const [form, setForm] = useState({ password: "", repeatedpassword: "" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    try {
      const data = await resetPassword(token, form);

      // zmiana hasla uniewaznia wszystkie sesje, takze tutaj - wylogowujemy od razu
      removeToken();
      setUser(null);

      setSuccess(data.message);
    } catch (err) {
      setError(err.message);
    }
  }

  // ktory ekran pokazac
  let content;
  if (!token) {
    content = <p className="login-error">Brak tokenu w linku. Otwórz link z maila jeszcze raz.</p>;
  } else if (success) {
    content = (
      <div className="login-body">
        <p className="login-success">{success}</p>
        <button className="login-button" onClick={() => navigate("/login")}>
          Przejdź do logowania
        </button>
      </div>
    );
  } else {
    content = (
      <form className="login-form" onSubmit={handleSubmit}>
        <input
          className="login-input"
          type="password"
          name="password"
          placeholder="Nowe hasło"
          value={form.password}
          onChange={handleChange}
          autoComplete="new-password"
          required
        />
        <input
          className="login-input"
          type="password"
          name="repeatedpassword"
          placeholder="Powtórz nowe hasło"
          value={form.repeatedpassword}
          onChange={handleChange}
          autoComplete="new-password"
          required
        />
        <button className="login-button" type="submit">
          Ustaw hasło
        </button>
      </form>
    );
  }

  return (
    <AuthCard title="Nowe hasło">
      {content}

      {error && <p className="login-error">{error}</p>}

      {/* po udanej zmianie hasla nowy link nie jest potrzebny */}
      {!success && (
        <div className="login-footer">
          <Link to="/forgot-password" className="login-link">Wyślij nowy link</Link>
        </div>
      )}
    </AuthCard>
  );
}

export default ResetPassword;
