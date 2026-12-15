import { difficultyLabels, languageIcons } from "../constants/exerciseconstants";

// tytul zadania, ikony jezykow (rozwiazane podswietlone) i poziom trudnosci
export default function ExerciseHeader({ title, difficulty, solvedLanguages }) {
  return (
    <div className="exercise-card-top">
      <div className="title-with-icons">
        <h1 className="exercise-details-title">{title}</h1>

        <div className="language-icons">
          {Object.entries(languageIcons).map(([lang, icon]) => (
            <img
              key={lang}
              src={icon}
              alt={lang}
              className={solvedLanguages.includes(lang) ? "language-icon solved" : "language-icon unsolved"}
            />
          ))}
        </div>
      </div>

      <span className={`difficulty-badge difficulty-${difficulty}`}>
        {difficultyLabels[difficulty]}
      </span>
    </div>
  );
}
