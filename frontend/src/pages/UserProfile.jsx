import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";

import { fetchUserById } from "../api/users";
import { fetchExercises } from "../api/exercises";
import { languageLabels } from "../constants/exerciseconstants";
import { formatDay, solvedStats } from "../utils";
import SolvedHistoryTable from "../components/SolvedHistoryTable";

// publiczny profil innego uzytkownika (bez emaila i bez kodu rozwiazan)
export default function UserProfile() {
  const { id } = useParams(); // z adresu /users/:id

  const [data, setData] = useState(null); // { user, history }; null = ladowanie
  const [exercises, setExercises] = useState([]);
  const [error, setError] = useState("");

  // [id] - nowy profil po zmianie adresu, np. /users/3 -> /users/5
  useEffect(() => {
    Promise.all([fetchUserById(id), fetchExercises()])
      .then(([userData, exercisesData]) => {
        setData(userData);
        setExercises(exercisesData);
        setError("");
      })
      .catch((err) => setError(err.message));
  }, [id]);

  if (error) return <div className="exercise-page">Błąd: {error}</div>;
  if (!data) return <div className="exercise-page">Ładowanie profilu...</div>;

  const { user, history } = data;
  const { solvedCount, perLanguage } = solvedStats(history);

  return (
    <div className="exercise-page">
      <Link to="/users" className="profile-back-link">← Wróć do listy użytkowników</Link>

      <div className="exercise-page-header">
        <h1>{user.username}</h1>
        <p className="profile-subtitle">Konto założone {formatDay(user.created_at)}</p>
      </div>

      <div className="stat-tiles">
        <div className="stat-tile stat-tile-main">
          <span className="stat-value">
            {solvedCount}<span className="stat-of"> / {exercises.length}</span>
          </span>
          <span className="stat-label">Rozwiązane zadania</span>
        </div>

        {Object.entries(languageLabels).map(([lang, label]) => (
          <div key={lang} className="stat-tile">
            <span className="stat-value">{perLanguage[lang] || 0}</span>
            <span className="stat-label">{label}</span>
          </div>
        ))}
      </div>

      <section className="exercise-details-card">
        <h2 className="profile-section-title">Historia rozwiązań</h2>

        {history.length === 0 ? (
          <p>Ten użytkownik nie rozwiązał jeszcze żadnego zadania.</p>
        ) : (
          <SolvedHistoryTable history={history} exercises={exercises} />
        )}
      </section>
    </div>
  );
}
