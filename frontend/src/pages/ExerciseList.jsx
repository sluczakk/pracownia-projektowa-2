import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { fetchExercises, fetchSolvedExercises } from "../api/exercises";
import { isLoggedIn } from "../api/auth";
import { difficultyLabels } from "../constants/exerciseconstants";
import ExerciseHeader from "../components/ExerciseHeader";

export default function ExerciseList() {
  const navigate = useNavigate();

  const [exercises, setExercises] = useState(null); // null = ladowanie
  // id zadania -> jezyki, w ktorych je rozwiazano, np. { "fizzbuzz": ["python", "java"] }
  const [solvedMap, setSolvedMap] = useState({});
  const [error, setError] = useState("");

  // filtry
  const [search, setSearch] = useState("");
  const [difficulty, setDifficulty] = useState("all");
  const [status, setStatus] = useState("all");

  useEffect(() => {
    // niezalogowany nie ma rozwiazan - zamiast zapytania pusta lista
    Promise.all([fetchExercises(), isLoggedIn() ? fetchSolvedExercises() : []])
      .then(([exercisesData, solvedData]) => {
        // [{ exercise_id, language }, ...] -> { exercise_id: [language, ...] }
        const grouped = {};
        for (const item of solvedData) {
          if (!grouped[item.exercise_id]) grouped[item.exercise_id] = [];
          grouped[item.exercise_id].push(item.language);
        }

        setExercises(exercisesData);
        setSolvedMap(grouped);
      })
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <div className="exercise-page">Błąd: {error}</div>;
  if (!exercises) return <div className="exercise-page">Ładowanie zadań...</div>;

  // fraza wyszukiwania bez spacji na koncach, malymi literami
  const query = search.trim().toLowerCase();

  // zadanie musi spelniac wszystkie filtry
  const filteredExercises = exercises.filter((exercise) => {
    const matchesSearch =
      exercise.title.toLowerCase().includes(query) ||
      exercise.description.toLowerCase().includes(query); // pusta fraza pasuje do wszystkiego

    const matchesDifficulty = difficulty === "all" || exercise.difficulty === difficulty;

    const isSolved = Boolean(solvedMap[exercise.id]);
    const matchesStatus =
      status === "all" ||
      (status === "solved" && isSolved) ||
      (status === "unsolved" && !isSolved);

    return matchesSearch && matchesDifficulty && matchesStatus;
  });

  function resetFilters() {
    setSearch("");
    setDifficulty("all");
    setStatus("all");
  }

  return (
    <div className="exercise-page">
      <div className="exercise-page-header">
        <h1>Zadania</h1>
      </div>

      <div className="exercise-filters">
        <input
          className="login-input exercise-search"
          type="text"
          placeholder="Szukaj po tytule lub opisie..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select className="language-select" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
          <option value="all">Wszystkie poziomy</option>
          {Object.entries(difficultyLabels).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>

        {/* tylko dla zalogowanych */}
        {isLoggedIn() && (
          <select className="language-select" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">Wszystkie zadania</option>
            <option value="solved">Rozwiązane</option>
            <option value="unsolved">Nierozwiązane</option>
          </select>
        )}
      </div>

      <p className="exercise-count">
        Znaleziono {filteredExercises.length} z {exercises.length} zadań
      </p>

      {filteredExercises.length === 0 && (
        <p className="exercise-empty">
          Brak zadań spełniających kryteria.{" "}
          <span className="login-link" onClick={resetFilters}>Wyczyść filtry</span>
        </p>
      )}

      <div className="exercise-list">
        {filteredExercises.map((exercise) => (
          <button key={exercise.id} className="exercise-card" onClick={() => navigate(`/exercises/${exercise.id}`)}>
            <ExerciseHeader
              title={exercise.title}
              difficulty={exercise.difficulty}
              solvedLanguages={solvedMap[exercise.id] || []}
            />
            <p className="exercise-description">{exercise.description}</p>
          </button>
        ))}
      </div>
    </div>
  );
}
