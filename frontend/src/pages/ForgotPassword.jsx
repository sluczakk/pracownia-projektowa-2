import { useState } from "react";
import { Link } from "react-router-dom";

import AuthCard from "../components/AuthCard";
import { forgotPassword } from "../api/auth";

// prosba o link do resetu hasla
function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    try {
      // gdy konta nie ma, backend zwraca blad - sukces = mail wyslany
      const data = await forgotPassword(email);
      setSuccess(data.message);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <AuthCard title="Reset hasła">
      {success ? (
        <p className="login-success">{success}</p>
      ) : (
        <form className="login-form" onSubmit={handleSubmit}>
          <p className="login-footer">Podaj email konta - wyślemy link do ustawienia nowego hasła.</p>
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
      )}

      {error && <p className="login-error">{error}</p>}

      <div className="login-footer">
        <Link to="/login" className="login-link">Wróć do logowania</Link>
      </div>
    </AuthCard>
  );
}

export default ForgotPassword;
