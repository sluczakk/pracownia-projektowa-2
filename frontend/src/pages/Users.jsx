import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { fetchUsers } from "../api/users";

// kolumny tabeli: klucz w danych z backendu + naglowek
const columns = [
  { key: "username", label: "Użytkownik" },
  { key: "total", label: "Rozwiązane zadania (dowolny język)" },
  { key: "python", label: "Python" },
  { key: "java", label: "Java" },
  { key: "cpp", label: "C++" },
];

export default function Users() {
  const [users, setUsers] = useState(null); // null = ladowanie
  const [error, setError] = useState("");
  // domyslnie najwiecej rozwiazanych na gorze
  const [sortKey, setSortKey] = useState("total");
  const [sortDir, setSortDir] = useState("desc");

  useEffect(() => {
    fetchUsers()
      .then(setUsers)
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <div className="exercise-page">Błąd: {error}</div>;
  if (!users) return <div className="exercise-page">Ładowanie...</div>;

  // ta sama kolumna -> odwrotny kierunek, inna kolumna -> sortowanie po niej
  function handleSort(key) {
    if (key === sortKey) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortKey(key);
      // nazwy domyslnie A-Z, liczby domyslnie od najwiekszej
      setSortDir(key === "username" ? "asc" : "desc");
    }
  }

  function compareNames(a, b) {
    return a.username.localeCompare(b.username, "pl"); // "pl" - kolejnosc polskich liter
  }

  // kopia tablicy, bo sort() zmienia oryginal
  const sortedUsers = [...users].sort((a, b) => {
    let result = sortKey === "username" ? compareNames(a, b) : a[sortKey] - b[sortKey];
    if (sortDir === "desc") result = -result;

    // remis -> alfabetycznie
    return result || compareNames(a, b);
  });

  return (
    <div className="exercise-page">
      <div className="exercise-page-header">
        <h1>Użytkownicy</h1>
      </div>

      <section className="exercise-details-card">
        <table className="profile-table">
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col.key} className="sortable-th" onClick={() => handleSort(col.key)}>
                  {col.label}
                  <span className={col.key === sortKey ? "sort-arrow" : "sort-arrow hidden"}>
                    {col.key === sortKey && sortDir === "asc" ? "▲" : "▼"}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sortedUsers.map((user) => (
              <tr key={user.id}>
                <td>
                  <Link to={`/users/${user.id}`} className="login-link">{user.username}</Link>
                </td>
                <td>{user.total}</td>
                <td>{user.python}</td>
                <td>{user.java}</td>
                <td>{user.cpp}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
