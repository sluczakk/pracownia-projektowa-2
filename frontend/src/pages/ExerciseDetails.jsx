import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";

import { fetchExerciseById, fetchSolutionsForExercise } from "../api/exercises";
import { isLoggedIn } from "../api/auth";
import { languageLabels } from "../constants/exerciseconstants";
import CodeRunner from "../components/CodeRunner";
import ExerciseHeader from "../components/ExerciseHeader";

export default function ExerciseDetails() {
  const { id } = useParams(); // z adresu /exercises/:id
  const navigate = useNavigate();

  const [exercise, setExercise] = useState(null);
  const [error, setError] = useState("");
  const [solvedLanguages, setSolvedLanguages] = useState([]); // np. ["python", "cpp"]
  const [solutions, setSolutions] = useState({});             // np. { python: "kod..." }

  useEffect(() => {
    fetchExerciseById(id)
      .then(setExercise)
      .catch((err) => setError(err.message));

    // rozwiazania sa zapisywane tylko dla zalogowanych
    if (isLoggedIn()) {
      fetchSolutionsForExercise(id)
        .then((data) => {
          setSolvedLanguages(data.map((item) => item.language));
          // [{ language, code }, ...] -> { python: "kod", ... }
          setSolutions(Object.fromEntries(data.map((item) => [item.language, item.code])));
        })
        .catch((err) => console.error(err));
    }
  }, [id]);

  // wywolywane przez CodeRunner po zaliczeniu zadania - aktualizuje ikony bez przeladowania
  function handleSolved(language, code) {
    if (!solvedLanguages.includes(language)) {
      setSolvedLanguages([...solvedLanguages, language]);
    }

    // backend zapisuje kod tylko zalogowanym, wiec "Moje rozwiazanie" tez tylko dla nich
    if (isLoggedIn()) {
      setSolutions({ ...solutions, [language]: code });
    }
  }

  if (error) return <div className="exercise-page">Błąd: {error}</div>;
  if (!exercise) return <div className="exercise-page">Ładowanie zadania...</div>;

  return (
    <div className="exercise-page">
      <button className="back-button" onClick={() => navigate("/exercises")}>
        ← Powrót
      </button>

      <div className="exercise-details-card">
        <ExerciseHeader title={exercise.title} difficulty={exercise.difficulty} solvedLanguages={solvedLanguages} />

        {solvedLanguages.length > 0 && (
          <p className="exercise-solved-languages">
            Zadanie rozwiązano w językach: {solvedLanguages.map((lang) => languageLabels[lang] || lang).join(", ")}
          </p>
        )}

        <div className="exercise-full-description">{exercise.description}</div>
      </div>

      {/* key - po zmianie zadania edytor tworzy sie od nowa, z domyslnym kodem */}
      <CodeRunner
        key={exercise.id}
        exerciseId={exercise.id}
        exerciseTitle={exercise.title}
        solutions={solutions}
        onSolved={handleSolved}
      />
    </div>
  );
}
