import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";

import { fetchProfile, changePassword, requestPasswordChangeLink } from "../api/profile";
import { fetchExercises, fetchSolvedExercises } from "../api/exercises";
import { isLoggedIn, saveToken, fetchFeatures } from "../api/auth";
import { languageLabels } from "../constants/exerciseconstants";
import { formatDate, solvedStats } from "../utils";
import SolvedHistoryTable from "../components/SolvedHistoryTable";

// profil zalogowanego uzytkownika
export default function Profile() {
  const [profile, setProfile] = useState(null); // null = ladowanie
  const [exercises, setExercises] = useState([]);
  const [solved, setSolved] = useState([]);
  const [emailEnabled, setEmailEnabled] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isLoggedIn()) return;

    Promise.all([
      fetchProfile(),
      fetchExercises(),
      fetchSolvedExercises(),
      fetchFeatures().catch(() => ({ emailEnabled: false })),
    ])
      .then(([profileData, exercisesData, solvedData, features]) => {
        setProfile(profileData);
        setExercises(exercisesData);
        setSolved(solvedData);
        setEmailEnabled(Boolean(features.emailEnabled));
      })
      .catch((err) => setError(err.message));
  }, []);

  // strona tylko dla zalogowanych
  if (!isLoggedIn()) return <Navigate to="/login" replace />;

  if (error) return <div className="exercise-page">Błąd: {error}</div>;
  if (!profile) return <div className="exercise-page">Ładowanie profilu...</div>;

  const { solvedCount, perLanguage } = solvedStats(solved);

  return (
    <div className="exercise-page">
      <div className="exercise-page-header">
        <h1>Mój profil</h1>
      </div>

      <div className="profile-grid">
        <section className="exercise-details-card">
          <h2 className="profile-section-title">Dane konta</h2>
          <p><span className="profile-label">Nazwa użytkownika:</span> {profile.username}</p>
          <p><span className="profile-label">Email:</span> {profile.email}</p>
          <p><span className="profile-label">Konto założone:</span> {formatDate(profile.created_at)}</p>
        </section>

        <section className="exercise-details-card">
          <h2 className="profile-section-title">Statystyki</h2>
          <p><span className="profile-label">Rozwiązane zadania:</span> {solvedCount} / {exercises.length}</p>
          {Object.entries(languageLabels).map(([lang, label]) => (
            <p key={lang}><span className="profile-label">{label}:</span> {perLanguage[lang] || 0}</p>
          ))}
        </section>

        {/* przy wlaczonych emailach haslo zmienia sie tylko linkiem z maila */}
        {emailEnabled ? <PasswordLink /> : <PasswordForm />}
      </div>

      <section className="exercise-details-card">
        <h2 className="profile-section-title">Historia rozwiązań</h2>

        {solved.length === 0 ? (
          <p>
            Nie rozwiązano jeszcze żadnego zadania.{" "}
            <Link to="/exercises" className="login-link">Przejdź do zadań</Link>
          </p>
        ) : (
          <SolvedHistoryTable history={solved} exercises={exercises} />
        )}
      </section>
    </div>
  );
}

// zmiana hasla linkiem wyslanym na email konta
function PasswordLink() {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  async function handleClick() {
    setMessage("");
    setError("");
    setSending(true);

    try {
      const data = await requestPasswordChangeLink();
      setMessage(data.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="exercise-details-card">
      <h2 className="profile-section-title">Zmień hasło</h2>

      <div className="profile-form">
        <p>Wyślemy na Twój adres email link, pod którym ustawisz nowe hasło.</p>
        <button className="login-button" onClick={handleClick} disabled={sending}>
          {sending ? "Wysyłanie..." : "Wyślij link do zmiany hasła"}
        </button>
      </div>

      {message && <p className="profile-success">{message}</p>}
      {error && <p className="login-error">{error}</p>}
    </section>
  );
}

// formularz zmiany hasla (emaile wylaczone)
function PasswordForm() {
  const emptyForm = { currentPassword: "", newPassword: "", repeatedNewPassword: "" };

  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage("");
    setError("");

    try {
      const data = await changePassword(form);

      // zmiana hasla uniewaznia stare tokeny (token_version) - zapisujemy nowy,
      // zeby to urzadzenie zostalo zalogowane, a inne nie
      if (data.token) saveToken(data.token);

      setMessage(data.message);
      setForm(emptyForm);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="exercise-details-card">
      <h2 className="profile-section-title">Zmień hasło</h2>

      <form className="profile-form" onSubmit={handleSubmit}>
        <input
          className="login-input"
          type="password"
          name="currentPassword"
          placeholder="Obecne hasło"
          value={form.currentPassword}
          onChange={handleChange}
          required
        />
        <input
          className="login-input"
          type="password"
          name="newPassword"
          placeholder="Nowe hasło"
          value={form.newPassword}
          onChange={handleChange}
          required
        />
        <input
          className="login-input"
          type="password"
          name="repeatedNewPassword"
          placeholder="Powtórz nowe hasło"
          value={form.repeatedNewPassword}
          onChange={handleChange}
          required
        />
        <button className="login-button" type="submit">Zmień hasło</button>
      </form>

      {message && <p className="profile-success">{message}</p>}
      {error && <p className="login-error">{error}</p>}
    </section>
  );
}
