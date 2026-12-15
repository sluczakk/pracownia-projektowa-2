import { Link } from "react-router-dom";

import { languageLabels } from "../constants/exerciseconstants";
import { formatDate } from "../utils";

// tabela historii rozwiazan (Profile i UserProfile)
// history = [{ exercise_id, language, solved_at }], exercises = lista wszystkich zadan
export default function SolvedHistoryTable({ history, exercises }) {
  // historia ma tylko id zadania - tytul bierzemy z listy zadan
  function exerciseTitle(id) {
    const exercise = exercises.find((ex) => ex.id === id);
    return exercise ? exercise.title : id;
  }

  return (
    <table className="profile-table">
      <thead>
        <tr>
          <th>Zadanie</th>
          <th>Język</th>
          <th>Data</th>
        </tr>
      </thead>
      <tbody>
        {history.map((item) => (
          <tr key={`${item.exercise_id}-${item.language}`}>
            <td>
              <Link to={`/exercises/${item.exercise_id}`} className="login-link">
                {exerciseTitle(item.exercise_id)}
              </Link>
            </td>
            <td>{languageLabels[item.language] || item.language}</td>
            <td>{formatDate(item.solved_at)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
